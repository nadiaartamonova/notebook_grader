let sessionToken;
export async function command(name, payload = {}) {
  let result;
  if (window.practicum?.[name]) result = await window.practicum[name](payload);
  else {
    if (!sessionToken) {
      const session = await fetch('/api/session', { cache: 'no-store' });
      if (!session.ok)
        throw new Error('Kohalik rakendus pole kättesaadav. Käivitage see ja proovige uuesti.');
      sessionToken = (await session.json()).token;
    }
    const response = await fetch('/api/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Practicum-Token': sessionToken },
      body: JSON.stringify({ command: name, payload }),
    });
    if (!response.ok) throw new Error('Ühendus kohaliku rakendusega puudub. Proovige uuesti.');
    result = await response.json();
  }
  if (!result.ok) throw new Error(result.error || 'Toimingut ei õnnestunud teha.');
  return result.data;
}
