import { clearAll } from './store.js';
document.querySelector('[data-clear]').addEventListener('click', () => {
  document.querySelector('[data-status]').textContent = clearAll() ? 'Deleted. Nothing of yours is saved in this browser.' : 'Your browser blocks site storage, so nothing was saved here.';
});
