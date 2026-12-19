// 起動。シードは起動時刻から作る（試験のときは固定のシードを渡す）。
import { createFlow } from './flow.js';
import { mount } from './ui.js';

const flow = createFlow(() => Date.now() >>> 0);
mount(document.getElementById('app'), flow);
