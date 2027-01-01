// セーブの読み書きと、はじめの状態。対戦の途中だけは、別の名前（VERSUS_KEY）に書く
import { INITIAL_STATE } from './config.js';
import { createInitialItems } from './items.js';
import { reopenNight } from './kaii.js';
import { migrateState } from './migrate.js';
import { syncRoster } from './roster.js';
import { STORY_KEY, VERSUS_KEY } from './versus.js';

export const STORAGE_KEY = STORY_KEY;

// keptHonors は、前のプレイの主人公から引き継ぐ能力の名前（ability_awards.js の KEPT_HONORS）
export function createBlankState(keptHonors = []) {
  return {
    keptHonors,
    ...INITIAL_STATE,
    screen: 'create_hero',
    prevScreen: 'command',
    tourWeeksLeft: 4,
    points: 15,
    visitedFronts: [],
    selectedMemberIndex: 0,
    viewTab: 'team',
    items: createInitialItems(),
    activeSmoke: null,
    royalMatch: null,
    matchPrep: null,
    savedLineup: null,
    message: '名前と守備位置を決めて入隊せよ！',
    lastMission: null,
    team: [],
  };
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createBlankState();
    const migrated = migrateState(JSON.parse(raw));
    if (!migrated) return createBlankState();
    if (typeof migrated.tourWeeksLeft !== 'number') migrated.tourWeeksLeft = 4;
    if (typeof migrated.points !== 'number') migrated.points = 15;
    if (!migrated.prevScreen) migrated.prevScreen = 'base';
    if (!Array.isArray(migrated.items)) migrated.items = createInitialItems();
    if (!migrated.viewTab) migrated.viewTab = 'team';
    return syncRoster(reopenNight(migrated));
  } catch {
    return createBlankState();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(state.versus ? VERSUS_KEY : STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
