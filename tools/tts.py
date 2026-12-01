# 批量生成语音并用语音识别核对：python tools/tts.py tools/voice.json assets/voice [只做这些key,逗号分隔]
# 已存在且核对通过的跳过；核对不过的重试 3 次，结果写到 tools/tts-report.json
import json, os, sys, subprocess, tempfile, glob, time, re, difflib
from mlx_audio.tts.utils import load_model
from mlx_audio.tts.generate import generate_audio
from mlx_audio.stt.utils import load_model as load_stt
lines = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
rep_path = 'tools/tts-report.json'
report = json.load(open(rep_path)) if os.path.exists(rep_path) else {}
model = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit')
stt = load_stt('mlx-community/Qwen3-ASR-1.7B-8bit')
STYLE = {'zh': ('vivian', 'chinese', '温柔亲切、像幼儿园老师在跟小朋友说话，吐字清楚，语速稍慢，开心'),
         'en': ('serena', 'english', 'A warm, cheerful kindergarten teacher speaking clearly and slowly to a young child.')}
CN = '零一二三四五六七八九十'
def cn(n):
    n = int(n)
    if n <= 10: return CN[n]
    if n < 20: return '十' + CN[n - 10]
    if n == 100: return '一百'
    return CN[n // 10] + '十' + (CN[n % 10] if n % 10 else '')
EN = 'zero one two three four five six seven eight nine ten'.split()
def norm(s, lang):
    s = s.lower()
    if lang == 'zh': s = re.sub(r'\d+', lambda m: cn(m.group()) if int(m.group()) <= 100 else m.group(), s)
    else: s = re.sub(r'\d', lambda m: EN[int(m.group())], s)
    return re.sub(r'[^\w]', '', s)
def score(a, b, lang): return difflib.SequenceMatcher(None, norm(a, lang), norm(b, lang)).ratio()
todo = [k for k in lines if (only is None or k in only) and (only is not None or not (os.path.exists(f'{out}/{k}.mp3') and report.get(k, {}).get('ok')))]
print('todo', len(todo), flush=True)
tmp = tempfile.mkdtemp(); t0 = time.time()
AF = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse'
for i, k in enumerate(todo):
    text, lang = lines[k]; voice, lc, style = STYLE[lang]
    best = None
    for f in glob.glob(f'{tmp}/*.mp3'): os.remove(f)
    for attempt in range(3):
        for f in glob.glob(f'{tmp}/*.wav'): os.remove(f)
        try:
            generate_audio(text=text, model=model, voice=voice, instruct=style, lang_code=lc, output_path=tmp,
                           file_prefix='x', audio_format='wav', join_audio=True, verbose=False, max_tokens=400)
            wav = sorted(glob.glob(f'{tmp}/*.wav'), key=os.path.getmtime)[-1]
            mp3 = f'{tmp}/try{attempt}.mp3'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', AF, '-ac', '1', '-ar', '24000', '-b:a', '40k', mp3], check=True)
            dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True).stdout)
            heard = stt.generate(mp3).text.strip()
            sc = score(text, heard, lang)
            maxdur = 1.5 + len(text) * (0.32 if lang == 'zh' else 0.11)
            ok = sc >= 0.8 and dur <= maxdur
            if best is None or (ok, sc) > (best[0], best[1]): best = (ok, sc, heard, dur, mp3)
            if ok: break
        except Exception as e:
            print('ERR', k, e, flush=True)
    if best:
        os.replace(best[4], f'{out}/{k}.mp3')
        report[k] = {'ok': best[0], 'score': round(best[1], 2), 'heard': best[2], 'dur': round(best[3], 2), 'text': text}
        if not best[0]: print('CHECK', k, text, '->', best[2], round(best[3], 1), flush=True)
    if i % 25 == 0:
        print(i, k, round(time.time() - t0), flush=True); json.dump(report, open(rep_path, 'w'), ensure_ascii=False, indent=0)
json.dump(report, open(rep_path, 'w'), ensure_ascii=False, indent=0)
print('done', round(time.time() - t0), 'bad', sum(1 for v in report.values() if not v['ok']), flush=True)
