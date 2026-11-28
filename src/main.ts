import './style.css';
import type { Settings } from './config';
import { loadSettings, saveSettings } from './storage';
import { homeScreen } from './ui/home';
import { playScreen } from './ui/play';
import { resultScreen } from './ui/result';
import { settingsScreen } from './ui/settings';
import type { AppContext, Screen } from './ui/types';

const root = document.getElementById('app')!;
let settings: Settings = loadSettings();
let cleanup: () => void = () => {};

function show(screen: Screen) {
  cleanup();
  root.replaceChildren();
  window.scrollTo(0, 0);
  cleanup = screen(root, ctx);
}

const ctx: AppContext = {
  get settings() {
    return settings;
  },
  updateSettings(patch) {
    settings = { ...settings, ...patch };
    saveSettings(settings);
  },
  goHome: () => show(homeScreen),
  goSettings: () => show(settingsScreen),
  goGame: () => show(playScreen),
  goResult: (result) => show(resultScreen(result)),
};

ctx.goHome();
