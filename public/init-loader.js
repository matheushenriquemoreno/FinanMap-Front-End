// Remove o loader inicial assim que a aplicação Vue for montada
(function () {
  function removeLoader() {
    var loader = document.getElementById('app-initial-loader');
    if (loader) {
      loader.classList.add('fade-out');
      setTimeout(function () {
        loader.remove();
      }, 500);
    }
  }

  var observer = new MutationObserver(function () {
    var appEl = document.getElementById('q-app') || document.querySelector('[data-v-app]');
    if (appEl && appEl.children.length > 0) {
      removeLoader();
      observer.disconnect();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Fallback: remove após 8 segundos independentemente do estado da montagem
  setTimeout(removeLoader, 8000);
})();
