// いまの画面から、すぐに出るかもしれない動く場面の絵を、先に読んでおく
import { preloadFaceoff, preloadFinish, preloadInserts, preloadSurgery, preloadVoyage } from './insert.js';

const BUGLE_SCREENS = ['base', 'mission_select', 'command', 'event', 'clinic', 'match_intro']; // このあと、出撃のラッパが鳴ることがある

export function preloadFor({ screen, front }, sound, root = document.body) {
  if (['base', 'mission_select'].includes(screen)) preloadInserts(root, front);
  if (['base', 'command', 'event', 'clinic'].includes(screen)) preloadVoyage(root);
  if (screen === 'clinic') preloadSurgery(root);
  if (screen === 'match_intro') preloadFaceoff(root);
  if (screen === 'royal_match') preloadFinish(root);
  if (BUGLE_SCREENS.includes(screen)) sound.prepareBugle();
}
