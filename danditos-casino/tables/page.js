/* On its own page a game links back to the casino; inside the casino the lobby bar does that job. */
{const lobby=parent!==window&&window.name=='dandito-lobby';document.documentElement.classList.toggle('solo',!lobby)}
