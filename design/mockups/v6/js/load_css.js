"use strict";
/** @file Load the stylesheet with "?v=" and the time, so a refresh always picks up the newest styles (see load.js). */
document.write('<link rel="stylesheet" href="app.css?v=' + Date.now() + '">');
