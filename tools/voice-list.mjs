// 输出所有语音条目 JSON：{key: [text, lang]}
import { VOICE } from '../js/data.js';
process.stdout.write(JSON.stringify(VOICE));
