import { render } from 'preact';
import './tokens.css';
import './app.css';
import './fun.css';
import { App } from './App.jsx';
import { initScreen } from './lib/screen.js';
import { initSound } from './lib/sound.js';

initSound();
initScreen();
render(<App />, document.getElementById('app'));
