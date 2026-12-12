// Mojo Studios entry point. Imports run in this order, which matters:
// Cmp is built up by each section, then mojo and the play library extend it, then Transcribe wraps navigation.

import './boot/profile-cleanup.js';
import './audio/ks-worklet.js';
import './data/badges.js';
import './data/learn-data.js';
import './core/storage.js';
import './ui/toast.js';
import './ui/shell-events.js';
import './notation/sheet.js';
import './audio/sample-bank.js';
import './app/cmp.js';
import './sections/compose/setup.js';
import './sections/sightread.js';
import './economy/bux-bank-shop.js';
import './sections/me.js';
import './economy/sticker-board-legacy.js';
import './sections/learn/lessons.js';
import './sections/learn/diagrams.js';
import './sections/compose/harmony.js';
import './sections/compose/parts-measures.js';
import './sections/compose/pitch.js';
import './sections/compose/time-signature.js';
import './sections/compose/editing.js';
import './sections/play/toolbox.js';
import './sections/compose/selection.js';
import './sections/compose/file.js';
import './sections/compose/surprise.js';
import './sections/compose/rhythm-validator.js';
import './admin/admin.js';
import './sections/compose/toggles.js';
import './notation/render.js';
import './audio/scheduler.js';
import './audio/tones.js';
import './audio/transport.js';
import './app/start.js';
import './mojo/wardrobe.js';
import './mojo/fit.js';
import './mojo/closet.js';
import './app/home.js';
import './economy/shop.js';
import './sections/compose/assignments.js';
import './mojo/hooks.js';
import '../songs.js'; // song library (window.SONG_LIBRARY)
import './sections/play/library.js';
import './sections/reps.js';
import '../transcribe.js';
