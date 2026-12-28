// Works out how the Korean, Japanese and Chinese in our English texts is said, and writes content/<lang>/readings.json.
//   npm run readings            all three
//   npm run readings -- --test  also compares the method with the readings on the cards
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { romanizeKorean } from "../src/lib/hangul.ts";
import { isHan, markPinyin } from "../src/lib/chinese.ts";
import { furigana, kanaSound, kanaToRomaji, plainReading } from "../src/lib/japanese.ts";
import { chineseWords, dictionary, learnChinese } from "./chinese-lib.mjs";
import { chineseTexts, japaneseTexts, readLessons } from "./lessons-lib.mjs";
import { kanaText, pinyinOf, plainText, romajiOf } from "../src/lib/ruby.ts";
import { textsWithReadings } from "./readings-lib.mjs";
import { scriptRuns } from "../src/lib/readings.ts";

// Corrections by hand, for a whole phrase as it stands in the text.
const FIXES = {
  ja: { 就活: "shuukatsu", では: "de wa", 日本: "nihon", 時: "ji", アンナです: "anna desu", 今に寝ます: "ima ni nemasu", 歳を取る: "toshi o toru", 一日: "ichinichi",
    角で右を曲がってください: "kado de migi o magatte kudasai", 角に右を曲がってください: "kado ni migi o magatte kudasai", 角を右に曲がります: "kado o migi ni magarimasu", 角を曲がります: "kado o magarimasu",
    家の前を行ったり来たりしました: "ie no mae o ittari kitari shimashita", 猫の額のような庭: "neko no hitai no you na niwa", 十九日: "juukunichi", 令和八年: "reiwa hachinen", "月 火 水 木 金 土 日": "getsu ka sui moku kin do nichi",
    今家を出るところです: "ima ie o deru tokoro desu", 毎朝公園で走ります: "maiasa kouen de hashirimasu", ふゆのうみ: "fuyu no umi", やまのゆき: "yama no yuki", はいけません: "wa ikemasen", 私はも: "watashi wa mo", 私はも会社員です: "watashi wa mo kaishain desu", きれいだね: "kirei da ne", 勉強してない: "benkyou shitenai",
    翻訳を直していただけませんか: "hon'yaku o naoshite itadakemasen ka", 雨が降りたいです: "ame ga furitai desu",
    // Forms that don't exist: wrong answers to choose from.
    静かくなかった: "shizukakunakatta", 静かくなかったです: "shizukakunakatta desu", 静かくなりました: "shizukaku narimashita", 買あない: "kaanai", 買いない: "kainai", 買られる: "kairareru", 帰ます: "kaemasu", 書ます: "kamasu",
    来おう: "koou", 来ば: "kuba", 来ろう: "korou", 行っじゃった: "ijjatta", 飲って: "notte", 飲よう: "noyou", 飲みる: "nomiru", 待させる: "masaseru",
  },
  zh: { 可以放心地退出去: "kěyǐ fàngxīn de tuì chūqù", 用心地听: "yòngxīn de tīng", 在雪地上滑行: "zài xuědì shang huáxíng", 往后退: "wǎng hòu tuì", 他本能地往后退: "tā běnnéng de wǎng hòu tuì",
    西北风: "xīběifēng", 西餐厅: "xīcāntīng", 中餐厅: "zhōngcāntīng", 被公认为: "bèi gōngrèn wéi", 被评选为: "bèi píngxuǎn wéi", 流行性感冒: "liúxíngxìng gǎnmào", 网球场: "wǎngqiúchǎng", 足球场: "zúqiúchǎng",
    天空中: "tiānkōng zhōng", 医学生: "yīxuéshēng", 医学院: "yīxuéyuàn", 发动机: "fādòngjī", 热气球: "rèqìqiú", 书画展: "shūhuàzhǎn", 手工艺品: "shǒugōng yìpǐn", 零售价: "língshòujià", 眼看着车开走了: "yǎnkànzhe chē kāizǒu le",
    接受不了: "jiēshòu buliǎo", 连上网: "liánshàng wǎng", 结果他真做到了: "jiéguǒ tā zhēn zuòdào le", 何以见得: "héyǐ jiàndé", 居住地: "jūzhùdì", 大写字母: "dàxiě zìmǔ", 小写字母: "xiǎoxiě zìmǔ", 一百一十: "yìbǎi yīshí",
    来源于生活: "láiyuán yú shēnghuó", 提心吊胆地过日子: "tíxīn-diàodǎn de guò rìzi", 日子过得很滋润: "rìzi guò de hěn zīrùn", 转过身来: "zhuǎn guò shēn lái", 靠过道: "kào guòdào", "以前孩子们上学得走两个小时山路，现在十分钟就到了": "yǐqián háizimen shàngxué děi zǒu liǎng ge xiǎoshí shānlù, xiànzài shí fēnzhōng jiù dào le", "李明一五点起床。": "Lǐ Míng yī wǔ diǎn qǐchuáng." },
  ko: {},
};

// Words in kana that the lessons don't have, and that would fall apart: もの is no も with a の.
const KANA_WORDS = "もの できない できたら できて はいって はいない ほんと いられない いただけます たがって したがって おおった おおくて おおの おおゆき やまない られます んだって もしも ときたら まちました まっている それから どうどう どうにか またいで よりそう だけだ".split(" ");

const require = createRequire(import.meta.url);
const TEST = process.argv.includes("--test");
const read = (lang, file) => file === "lessons" ? readLessons(`content/${lang}`) : (existsSync(`content/${lang}/${file}.json`) ? JSON.parse(readFileSync(`content/${lang}/${file}.json`, "utf8")) : []);
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{M}]/gu, "").normalize("NFC");
const halves = (cards) => {
  const all = cards.filter((c) => c.example && c.example_romanization);
  return [all.filter((_, i) => i % 2), all.filter((_, i) => i % 2 === 0)];
};
const SIGNS = { "，": ",", "、": ",", "。": ".", "？": "?", "！": "!", "：": ":", "「": '"', "」": '"', "『": '"', "』": '"', "（": "(", "）": ")", "＿": "_" };
const tidy = (s) => s.replace(/[，、。？！：「」『』（）＿]/g, (c) => SIGNS[c]).replace(/\s+([,.?!:)])/g, "$1").replace(/([(])\s+/g, "$1").replace(/\s*([/_])\s*/g, "$1").replace(/~\s+/g, "~").replace(/…(\s*…)+/g, "…").replace(/\s+/g, " ").trim();
const cardsOf = (lang) => read(lang, "cards").map((c) => ({ ...c, example: (c.example ?? "").replace(/[{}]/g, "") }));

function report(lang, cards, say, want) {
  let right = 0;
  let words = 0;
  const wrong = [];
  for (const c of cards) {
    const [got, good] = [say(c.example), want(c)].map((s) => s.split(/\s+/).map(plain).filter(Boolean));
    const rest = [...got];
    let hit = 0;
    for (const w of good) if (rest.includes(w)) hit += rest.splice(rest.indexOf(w), 1).length;
    words += good.length;
    right += hit;
    if (got.join("") !== good.join("")) wrong.push(`${c.example}\n     got  ${say(c.example)}\n     want ${want(c)}`);
  }
  console.log(`${lang}: ${((100 * right) / words).toFixed(1)}% of words right, ${cards.length - wrong.length} of ${cards.length} unseen sentences right to the letter`);
  for (const w of wrong.filter((_, i) => i % Math.ceil(wrong.length / 25) === 0)) console.log("   " + w);
}

/** A phrase that is a card itself is read as on the card: こんにちは is konnichiwa, not konnichiha. */
function fromCards(lang, cards, runs) {
  const own = new Map();
  const terms = new Set(cards.map((c) => c.term));
  const note = (word, reading) => {
    if (!word || [...word].length < 2) return;
    // Words that are written the same but read differently are left to the context.
    own.set(word, own.has(word) && plain(own.get(word)) !== plain(reading) ? null : (own.get(word) ?? reading));
  };
  for (const c of cards) if (c.romanization) note(c.term, c.romanization);
  if (lang === "ja") for (const c of cards) if (c.romanization && c.pronunciation && !terms.has(c.pronunciation)) note(c.pronunciation, c.romanization);
  const found = {};
  for (const run of runs) {
    const [, word, end] = /^(.*?)([。？！]*)$/s.exec(run);
    if (own.get(word)) found[run] = own.get(word) + end.replace("。", ".").replace("？", "?").replace("！", "!");
  }
  return found;
}

const makers = {
  // Korean follows rules; only the words that break them are written down.
  ko(cards) {
    const odd = {};
    const add = (word, reading) => {
      const [rule, said] = [plain(romanizeKorean(word)), plain(reading)];
      // A different first letter comes from the word before it: 할 일이 is hal liri.
      if (/^[\uac00-\ud7a3]+$/.test(word) && rule !== said && rule[0] === said[0]) odd[word] = reading.toLowerCase().replace(/[^a-z]/g, "");
    };
    for (const c of cards) {
      const words = c.example.split(/\s+/);
      const said = (c.example_romanization ?? "").split(/\s+/);
      if (words.length === said.length) words.forEach((w, i) => add(w.replace(/[^\uac00-\ud7a3]/g, ""), said[i]));
    }
    for (const c of cards) if (c.romanization) add(c.term, c.romanization);
    if (TEST) console.log(`ko: ${Object.keys(odd).length} words don't follow the rules`);
    return odd;
  },

  zh(cards, runs) {
    const { pinyin } = require("pinyin-pro");
    const learn = (list) => learnChinese(cards, list);
    const maker = (dict, own = {}) => (text) => {
      const chars = [...text];
      const single = pinyin(text, { type: "array", toneSandhi: false, nonZh: "spaced" });
      const usual = single.length === chars.length ? single : chars.map((c) => pinyin(c));
      // The cut with the fewest words, where a lone character that is no known word counts double: 有 时间, not 有时 间.
      const best = [{ cost: 0 }];
      chars.forEach((c, i) => {
        for (let n = 1; n <= Math.min(8, chars.length - i); n++) {
          const word = chars.slice(i, i + n).join("");
          if (n > 1 && ![...word].every(isHan)) break;
          const r = isHan(c) ? ((n > 1 && own[word]) || dict.get(word, n === 1 ? 0.9 : 0.6)) : null;
          if (!r && n > 1) continue;
          const cost = best[i].cost + (own[word] && r ? 1 : r ? 1.1 : own[word] ? 1.2 : 2);
          if (!best[i + n] || cost <= best[i + n].cost) best[i + n] = { cost, from: i, word, r: r ?? usual[i] };
        }
      });
      const out = [];
      for (let i = chars.length; i > 0; i = best[i].from) out.unshift(best[i]);
      out.forEach((w, i) => {
        const before = out[i - 1]?.word ?? "";
        if (w.word === "得" && isHan(before.at(-1) ?? "")) w.r = /^(我|你|您|他|她|我们|你们|他们|她们|就|都|也|还|总|必|非|可)$/.test(before) ? "děi" : "de";
        if (w.word === "地" && [...before].length > 1) w.r = "de";
        // 张医生 is Doctor Zhang.
        if (/^[王李张陈刘杨赵黄周吴林高马]$/.test(w.word) && /^(?:老师|医生|经理|先生|小姐|女士|阿姨|叔叔|师傅)/.test(out[i + 1]?.word ?? "")) w.r = w.r[0].toUpperCase() + w.r.slice(1);
        if (w.word === "过") w.r = !isHan(before.at(-1) ?? "") || /^(?:我|你|您|他|她|我们|你们|他们|她们|大家|怎么|一起|不|想|要|会|能|可以|都|也|在|给|别|今天|明天)$/.test(before) ? "guò" : "guo";
        if (w.word === "只") w.r = /[一二两三四五六七八九十几这那每]$/.test(before) ? "zhī" : "zhǐ";
      });
      // 不, 一, 里 and 上 depend on their neighbours, as in the lessons.
      const marked = markPinyin(out.map((w) => (/^[不一里上]$/.test(w.word) || !isHan(w.word[0]) ? w.word : `{${w.word}|${w.r}}`)).join(" "), { 里: "lǐ", 上: "shàng" });
      return tidy(marked.replace(/\{[^{}|]+\|([^{}|]+)\}/g, "$1"));
    };
    if (TEST) {
      const [a, b] = halves(cards);
      report("zh", b, maker(learn(a)), (c) => c.example_romanization);
    }
    const dict = learn(cards);
    // Lessons write their words apart. What they explain is said the same way as in their sentences.
    const written = [...new Set(chineseTexts(read("zh", "lessons")))];
    const { words, guessed, unsure } = chineseWords(cards, written);
    for (const w of unsure) console.log(`zh: ${w} has more than one reading. Write the right one in the lesson: {${w}|pinyin}`);
    if (process.argv.includes("--words")) console.log("zh: not on a card:", guessed.map((w) => `${w} ${words[w]}`).join(" · "));
    writeFileSync("content/zh/pinyin.json", `{\n${Object.keys(words).sort().map((w) => `${JSON.stringify(w)}:${JSON.stringify(words[w])}`).join(",\n")}\n}\n`);
    for (const [w, r] of Object.entries(words)) if (!dict.get(w, 0.6)) dict.add(w, r, 3);
    const known = new Map();
    for (const t of written) {
      const marked = markPinyin(t, words);
      const [text, said] = [plainText(marked).replace(/。$/, ""), pinyinOf(marked)];
      known.set(text, known.has(text) && known.get(text) !== said ? null : said);
    }
    const maySay = maker(dict, words);
    const say = (run) => known.get(run.replace(/。$/, "")) ?? maySay(run);
    return Object.fromEntries(runs.map((r) => [r, say(r)]).filter(([, v]) => /[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/i.test(v) && !/[\u2e80-\u9fff]/.test(v)));
  },

  async ja(cards, runs) {
    const kuromoji = require("kuromoji");
    const dicPath = path.join(path.dirname(require.resolve("kuromoji/package.json")), "dict");
    const tokenizer = await new Promise((ok, fail) => kuromoji.builder({ dicPath }).build((e, t) => (e ? fail(e) : ok(t))));
    const kanji = /[\u3400-\u9fff々]/;
    const learn = (list) => {
      const dict = dictionary();
      for (const c of cards) if (c.pronunciation) dict.add(c.term, c.pronunciation.trim(), 3);
      for (const c of list) {
        // Each word of the reading with the piece of text it belongs to.
        const parts = furigana(c.example, c.example_romanization ?? "");
        if (!parts) continue;
        const spaced = (c.example_romanization ?? "").trim().split(/\s+/);
        let [p, inPart, word] = [0, 0, ""];
        for (const w of spaced) {
          let left = plainReading(w).length;
          word = "";
          let clean = true;
          while (left > 0 && p < parts.length) {
            const size = [...(parts[p].ruby ?? parts[p].text)].length;
            const take = Math.min(left, size - inPart);
            if (parts[p].ruby && take < size) clean = false;
            word += parts[p].ruby ? (inPart === 0 ? parts[p].text : "") : [...parts[p].text].slice(inPart, inPart + take).join("");
            left -= take;
            inPart += take;
            if (inPart >= size) [p, inPart] = [p + 1, 0];
          }
          const [text, reading] = [word, plainReading(w)].map((x) => x.replace(/[、。！？「」『』（）…]/g, ""));
          if (clean && /^[おご]?[\u3400-\u9fff]/.test(text)) dict.add(text, reading);
        }
      }
      return dict;
    };
    /** 正しく from 正しい: the kanji keep their reading, the ending changes. */
    const ending = (t, dict) => {
      const known = t.basic_form !== t.surface_form && !/^来/.test(t.surface_form) && dict.get(t.basic_form, 0.6);
      const [word, base] = [t.surface_form, t.basic_form].map((x) => /^(.*[\u3400-\u9fff々])(.*)$/.exec(x));
      return known && word && base && word[1] === base[1] && known.endsWith(base[2]) ? known.slice(0, known.length - base[2].length) + word[2] : null;
    };
    const maker = (dict) => (text) => {
      // 〜は〜です: every gap starts a new word, and a particle after it is said as one.
      if (/[〜～]/.test(text)) {
        const pieces = text.split(/[〜～]/);
        return tidy(pieces.map((p) => (/[\p{L}]/u.test(p) ? p.replace(/^は(?!い[っるりまろれ]|い$|[じずなっんらや])/, "は ").replace(/^へ(?=と|の|$)/, "へ ") : p)).map((p) => (/^(は|へ) /.test(p) ? `${p[0] === "は" ? "wa" : "e"} ${p.slice(2) ? plainSay(dict)(p.slice(2)) : ""}` : p ? plainSay(dict, true)(p) : "")).join(" ~")).replace(/~ +/g, "~");
      }
      return plainSay(dict)(text);
    };
    const kanaWords = new Set(cards.flatMap((c) => [c.term, plainReading(c.pronunciation ?? "")]).filter((w) => w.length > 1));
    /** わたしは → わたし は, きれいでは → きれい で は: for texts that are written with spaces already. */
    const cutKana = (piece) => {
      const [, word, end] = /^(.*?)([。？！、]*)$/.exec(piece);
      if (kanaWords.has(word)) return piece;
      const m = /^(..+?)(です|でした|ですか|(?:で|に|と|から|まで)は|では|は|へ|を|が|に|で|と|も|の|から|まで)$/.exec(word);
      if (!m || (/^(て|に|で|と|も|の)$/.test(m[2]) && !kanaWords.has(m[1]) && m[1].length < 3)) return piece;
      return `${cutKana(m[1])} ${m[2].replace(/^(で|に|と|から|まで)は$/, "$1 は").replace("ですか", "です か")}${end}`;
    };
    /** Kana in one piece. を is always a particle, and は is one in では, には, とは and ては before these endings. */
    const sayKana = (text) =>
      tidy(
        text
          .split("を")
          .map((p) =>
            p
              .replace(/^(それ|これ|あれ|どれ|なに|それだけ|じつ|また|おなまえ|おつり|おに|ふく)は(?=.|$)/, "$1 WA ")
              .replace(/(だけで|で|に|と|て)は(?=$|[。、]|ない|なか|なら|あり|いられ|いけ|おか|すま)/g, " $1 WA ")
              .split(/( WA )/)
              .map((x) => (x === " WA " ? " wa " : kanaSound(x.trim())))
              .join(""),
          )
          .join(" o "),
      );
    // Lessons are written with spaces, so they show where kana words begin and end: あまりしません is あまり しません.
    const written = [...new Set(japaneseTexts(read("ja", "lessons")))].filter((t) => !/[A-Za-z_]/.test(t));
    const kanaOnly = (w) => /^[\u3041-\u3096\u30a1-\u30fc]+$/.test(w);
    const pieces = written.flatMap((t) => t.split(/[\s、。！？「」]+/));
    const whole = new Set([...pieces.filter(kanaOnly), ...KANA_WORDS]);
    // かったです after 〜: the first piece may be an ending, as in {高|たか}かった.
    const endings = new Set(pieces.map((w) => /\}([^{}]+)$/.exec(w)?.[1]).filter((w) => w && kanaOnly(w)));
    /** The fewest words of our lessons that make up the text, or null. */
    const cut = (text, open) => {
      const best = [[]];
      for (let end = 1; end <= text.length; end++)
        for (let at = 0; at < end; at++) {
          const w = text.slice(at, end);
          const fits = whole.has(w) || (at === 0 && open && endings.has(w));
          // One letter alone is a particle, and that never comes first.
          if (!best[at] || !fits || (w.length === 1 && (at === 0 ? !open : !/[はがをにでともかへよねの]/.test(w)))) continue;
          if (!best[end] || best[at].length + 1 < best[end].length) best[end] = [...best[at], w];
        }
      return best[text.length] ?? null;
    };
    const plainSay = (dict, after = false) => (text) => {
      // ています and にします stand for what comes after a word, also without 〜.
      const open = after || /^[てでに]/.test(text);
      const [, kana, stop] = /^([\u3041-\u3096\u30a1-\u30fc]*)([。？！]?)$/.exec(text) ?? [];
      const words = kana && !kanaWords.has(kana) && cut(kana, open);
      if (words) return tidy(kanaToRomaji(words.join(" ") + stop));
      if (/^[\u3041-\u30ff\s。？！、]+$/.test(text)) {
        if (/\s/.test(text.trim())) return tidy(kanaToRomaji(text.trim().split(/\s+/).map(cutKana).join(" ")));
        if (kanaWords.has(text) || (text.length < 6 && !/[はへを]./.test(text) && !/.[はへを]$/.test(text))) return sayKana(text);
        // A word the tokenizer doesn't know falls apart into scraps: then it is one word.
        const parts = tokenizer.tokenize(text);
        if (parts.some((t, i) => (/っ$/.test(t.surface_form) && !/^[てたちと]/.test(parts[i + 1]?.surface_form ?? "")) || /^[ゃゅょっん]/.test(t.surface_form) || (t.surface_form.length === 1 && !/助|記号|接頭/.test(t.pos)))) return sayKana(text);
      }
      const tokens = tokenizer.tokenize(text);
      let out = "";
      let last = null;
      for (let i = 0; i < tokens.length; ) {
        const t = tokens[i];
        // The longest word we know that ends where a token ends.
        let [n, r] = [Math.min(7, tokens.length - i), null];
        for (; n > 0; n--) {
          const w = tokens.slice(i, i + n).map((x) => x.surface_form).join("");
          const part = n === 1 && (t.pos_detail_1 === "接尾" || last?.pos === "接頭詞" || (last?.pos === "名詞" && t.pos === "名詞" && [...w].length === 1));
          if (kanji.test(w) && !part && (r = dict.get(w, 0.6))) break;
        }
        if (t.surface_form === "九" && n <= 1 && tokens[i + 1]?.surface_form.startsWith("時")) [n, r] = [1, "く"];
        if (t.surface_form === "何" && n <= 1 && /^(で|です|でし|でしょ|と|の|だ|時|分|人|月|年|曜|回|度|歳|個|枚|本|冊|階|円|日)/.test(tokens[i + 1]?.surface_form ?? "")) [n, r] = [1, "なん"];
        const known = !!r;
        const base = known ? null : ending(t, dict);
        if (base) [n, r] = [1, base];
        else if (!known) {
          n = 1;
          r = t.surface_form;
          if (t.reading && t.reading !== "*") r = /[\u30a1-\u30fa]/.test(r) ? t.reading : t.reading.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
          if (t.surface_form === "日本") r = "にほん";
          // Numbers and 何 change with what follows: 九時 kuji, 四百 yonhyaku, 何ですか nan desu ka.
          const after = tokens[i + 1]?.surface_form ?? "";
          if (t.surface_form === "四") r = /^[時年人]/.test(after) ? "よ" : after.startsWith("月") ? "し" : "よん";
          if (t.surface_form === "七" && /^[百千万十円分]/.test(after)) r = "なな";
          // こんにちは: the は in it is said wa.
          if ((t.pos !== "助詞" || t.surface_form.length > 1) && /ハ$/.test(t.reading ?? "") && /ワ$/.test(t.pronunciation ?? "")) r = r.replace(/は$/, "わ");
        }
        const end = tokens[i + n - 1];
        const verb = /動詞|形容詞|助動詞/.test(last?.pos ?? "");
        const joins =
          !last || t.pos === "記号" || t.pos_detail_1 === "接尾" || (last.pos === "接頭詞" && !/^[今朝]$/.test(last.surface_form)) ||
          (t.pos === "助動詞" && verb && !/^(です|でし|だ|だっ|な|で|なら|でしょ|だろ)$/.test(t.surface_form)) ||
          (t.pos_detail_1 === "接続助詞" && /^(て|で|ば|ちゃ|じゃ)$/.test(t.surface_form) && verb) ||
          (last.pos_detail_1 === "数" && (t.pos_detail_1 === "数" || t.pos_detail_2 === "助数詞"));
        out += (joins ? "" : " ") + r;
        last = end;
        i += n;
      }
      return tidy(kanaToRomaji(out.trim()));
    };
    if (TEST) {
      const [a, b] = halves(cards);
      report("ja", b, maker(learn(a)), (c) => kanaToRomaji(c.example_romanization));
    }
    // Lessons write the reading into their sentences, so what they explain is said the same way.
    // The cards come first: a lesson only helps with words they don't have.
    const [fromCard, fromLesson] = [learn(cards), learn(written.map((t) => ({ example: plainText(t), example_romanization: kanaText(t) })))];
    const maySay = maker({ get: (word, share) => (fromCard.has(word) ? fromCard : fromLesson).get(word, share) });
    const known = new Map();
    // 一日 is tsuitachi or ichinichi: words with two readings are left to the context.
    for (const t of written) {
      const [text, roman] = [plainText(t).replace(/。$/, ""), romajiOf(t)];
      known.set(text, known.has(text) && known.get(text) !== roman ? null : roman);
    }
    const say = (r) => known.get(r.replace(/。$/, "")) ?? maySay(r);
    // One kanji that is no word by itself has several readings, and which one depends on the word it is taken from.
    const words = new Set(cards.map((c) => c.term));
    const unsure = (r) => /^[\u3400-\u9fff]$/.test(r) && !words.has(r);
    return Object.fromEntries(runs.map((r) => [r, unsure(r) ? "" : say(r)]).filter(([, v]) => /[a-z]/.test(v) && !/[\u3040-\u9fff]/.test(v)));
  },
};

await Promise.all(Object.keys(makers).map(async (lang) => {
  const runs = [...new Set(textsWithReadings(lang, (file) => read(lang, file)).flatMap((t) => scriptRuns(t, lang).map((r) => r.run)))].sort();
  const cards = cardsOf(lang);
  const map = await makers[lang](cards, runs);
  if (lang !== "ko") Object.assign(map, fromCards(lang, cards, runs));
  const rows = Object.entries({ ...map, ...FIXES[lang] }).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`);
  writeFileSync(`content/${lang}/readings.json`, `{\n${rows.join(",\n")}\n}\n`);
  console.log(`${lang}: ${rows.length} readings for ${runs.length} pieces of text`);
}));
