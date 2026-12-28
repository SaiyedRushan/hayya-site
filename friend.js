/*
 * The page an invite's link opens. The code comes after the #, which a browser
 * keeps to itself, so it never reaches the server this page came from. Nothing
 * here sends it anywhere either.
 *
 * The letters and the shape are the app's own (src/lib/friends/model.ts in the
 * app repo, `inviteIn`). Change both together.
 */
(() => {
  const page = document.getElementById('friend');
  const copied = document.getElementById('copied');
  const LETTERS = '[2-9A-HJKMNP-Z]';

  const codeIn = (hash) => {
    let text = hash.slice(1);
    try {
      text = decodeURIComponent(text);
    } catch {
      // A cut-off %.. in a mangled link: read it as it is.
    }
    const m = new RegExp(`^${LETTERS}{5}-?${LETTERS}{5}(?![A-Z0-9])`, 'i').exec(text.trim());
    if (!m) return null;
    const letters = m[0].toUpperCase().replace('-', '');
    return `${letters.slice(0, 5)}-${letters.slice(5)}`;
  };

  // iPads call themselves Macs, but no Mac has a touch screen.
  const ua = navigator.userAgent;
  const phone = /android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : null;
  page.dataset.on = phone ? 'phone' : 'computer';
  if (phone) page.dataset.phone = phone;

  let code = null;
  const show = () => {
    code = codeIn(location.hash);
    copied.textContent = '';
    if (code) {
      document.getElementById('code').textContent = code;
      document.getElementById('open').href = `hayya://friend/${code}`;
    }
    page.dataset.state = code ? 'code' : 'none';
  };
  show();
  addEventListener('hashchange', show);

  document.getElementById('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      copied.textContent = 'Copied. You can paste it in Hayya now.';
    } catch {
      copied.textContent = 'Your browser didn’t allow copying. Press and hold the code to copy it.';
    }
  });
})();
