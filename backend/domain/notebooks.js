import { mapPythonText } from './python-text.js';
import { nameTokens, redactTextNames } from './name-redaction.js';
import { UserError } from '../errors.js';

export const MAX_NOTEBOOK_BYTES = 5 * 1024 * 1024;
export function readNotebook(bytes) {
  if (!bytes.length || bytes.length > MAX_NOTEBOOK_BYTES)
    throw new UserError('Märkmiku suurus peab olema 1 baidist kuni 5 MB.');
  let notebook;
  try {
    notebook = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new UserError('Fail ei ole korrektne UTF-8 JSON-märkmik.');
  }
  if (notebook?.nbformat !== 4 || !Array.isArray(notebook.cells) || notebook.cells.length > 10000)
    throw new UserError('Vaja on Jupyter 4 vormingus märkmikku lahtrite massiiviga (kuni 10 000).');
  for (const cell of notebook.cells) {
    if (
      !cell ||
      !['code', 'markdown', 'raw'].includes(cell.cell_type) ||
      !(
        typeof cell.source === 'string' ||
        (Array.isArray(cell.source) && cell.source.every((s) => typeof s === 'string'))
      )
    ) {
      throw new UserError('Märkmikus leiti vale struktuuriga lahter.');
    }
  }
  return notebook;
}

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function preparePayload(notebook, student, assignment, requestId, filename = '') {
  const counts = {
    names: 0,
    typos: 0,
    labels: 0,
    paths: 0,
    handles: 0,
    numbers: 0,
    emails: 0,
    phones: 0,
    images: 0,
  };
  const suspicious = [];
  const flagged = new Set();
  function flag(text, reason, cell) {
    const key = JSON.stringify([cell, text, reason]);
    if (cell && !flagged.has(key)) {
      flagged.add(key);
      suspicious.push({ cell, text, reason });
    }
  }
  const tokens = nameTokens(student.name, filename);
  function replace(value, regex, marker, category) {
    return value.replace(regex, () => {
      counts[category]++;
      return marker;
    });
  }
  function sanitize(input, cell = null, codeText = false) {
    let value = input;
    value = value.replace(
      /((?:[A-Z]:[\\/]+Users[\\/]+|\/(?:home|Users)\/))([^\\/\r\n"'<>]+)/gi,
      (_, prefix) => {
        counts.paths++;
        return prefix + '[KASUTAJA]';
      },
    );
    value = value.replace(
      /(\b(?:github\.com|gitlab\.com|bitbucket\.org)\/)[a-z0-9_-]+(?:\.[a-z0-9_-]+)*/gi,
      (_, prefix) => {
        counts.handles++;
        return prefix + '[HÜÜDNIMI]';
      },
    );
    value = value.replace(
      /((?:^|[\s#*])(?:Nimi|Name|Имя|Autor|Author|Õpilane|Student)[ \t]*:[ \t]*)[^\r\n]+/giu,
      (_, prefix) => {
        counts.labels++;
        counts.names++;
        return prefix + '[ÜLIÕPILANE]';
      },
    );
    value = replace(
      value,
      /[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9.-]*[A-Z0-9])?\.[A-Z]{2,}/gi,
      '[E-POST]',
      'emails',
    );
    const redacted = redactTextNames(value, tokens);
    value = redacted.text;
    counts.names += redacted.count;
    counts.typos += redacted.typos;
    for (const item of redacted.suspicious) flag(item.text, item.reason, cell);
    if (codeText)
      for (const match of value.matchAll(
        /(?<![\p{L}\p{N}_])[\p{Lu}][\p{L}\p{M}]+[ \t]+[\p{Lu}][\p{L}\p{M}]+(?![\p{L}\p{N}_])/gu,
      )) {
        if (
          !match[0].includes('ÜLIÕPILANE') &&
          !match[0].includes('KASUTAJA') &&
          // Слова целиком заглавными (YYYY HH, AI) — форматы и сокращения, а не имена.
          !match[0].split(/[ \t]+/).some((w) => w === w.toLocaleUpperCase())
        )
          flag(match[0], 'Nimesarnane sõnapaar', cell);
      }
    if (student.student_number)
      value = replace(
        value,
        new RegExp(`(?<![\\p{L}\\p{N}])${escaped(student.student_number)}(?![\\p{L}\\p{N}])`, 'gu'),
        '[MATRIKLINUMBER]',
        'numbers',
      );
    value = replace(value, /\+\d(?:[\d ()-]{5,}\d)/g, '[VÕIMALIK TELEFON]', 'phones');
    value = replace(
      value,
      /!\[[^\]]*\]\([^)]*\)|<img\b[^>]*>|data:image\/[^\s"')>]+/gi,
      '[PILT EEMALDATUD]',
      'images',
    );
    return value;
  }
  const cells = notebook.cells.flatMap((cell, index) =>
    cell.cell_type === 'raw'
      ? []
      : [
          {
            number: index + 1,
            type: cell.cell_type,
            source:
              cell.cell_type === 'code'
                ? mapPythonText(
                    Array.isArray(cell.source) ? cell.source.join('') : cell.source,
                    (text) => sanitize(text, index + 1, true),
                  )
                : sanitize(
                    Array.isArray(cell.source) ? cell.source.join('') : cell.source,
                    index + 1,
                  ),
          },
        ],
  );
  const namesInWork = counts.names;
  const body = {
    requestId,
    assignment: {
      title: sanitize(assignment.name),
      description: sanitize(assignment.description),
      additional: sanitize(assignment.additional),
      rules: sanitize(assignment.rules),
      criteria: assignment.criteria.map((c, i) => ({
        key: `C${i + 1}`,
        name: sanitize(c.name),
        description: sanitize(c.description),
        points: c.points,
      })),
    },
    cells,
  };
  const findings = {
    ...counts,
    redactionVersion: 2,
    suspicious,
    names: namesInWork,
    nameNotFound: namesInWork === 0,
    excludedRawCells: notebook.cells.filter((c) => c.cell_type === 'raw').length,
    excludedOutputCells: notebook.cells.filter((c) => c.outputs?.length).length,
    excludedAttachmentCells: notebook.cells.filter(
      (c) => c.attachments && Object.keys(c.attachments).length,
    ).length,
  };
  return { body: JSON.stringify(body, null, 2), findings };
}
