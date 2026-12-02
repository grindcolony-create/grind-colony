/* The reminder feature now lives inside searchbar.js, so this file must not run it a second time.
   It only keeps the search bar at the very top of the Colony tab. */
document.head.insertAdjacentHTML('beforeend','<style>.mid>[role="search"]{order:-1}</style>');
