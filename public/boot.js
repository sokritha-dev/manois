// After a refresh the word is written first, so the page must not show for a moment before it. If something goes wrong, the page comes back by itself.
if (/^#(journey|playground)$/.test(location.hash) || self !== top || (performance.getEntriesByType('navigation')[0] || {}).type === 'reload') {
  document.documentElement.classList.add('booting');
  setTimeout(function () { document.documentElement.classList.remove('booting'); }, 5000);
}
