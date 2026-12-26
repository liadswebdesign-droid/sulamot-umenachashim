// The phone's back button. One extra history entry stands in front of the page; pressing back uses it up and the game answers
// inside itself (App decides how). The next tap puts a new one there, so two presses in a row do leave, as everywhere else.
export function initBack(onBack) {
  let armed = history.state?.rd === 1;
  window.addEventListener('click', () => {
    if (armed) return;
    armed = true;
    history.pushState({ rd: 1 }, '');
  }, true);
  window.addEventListener('popstate', () => {
    armed = history.state?.rd === 1;
    if (!armed) onBack();
  });
}
