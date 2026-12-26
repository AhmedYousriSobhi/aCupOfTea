// Ari's bar, on the home page: tap an order (or type one) and Ari serves a page from this site.
// No AI and no network service: a few rules over two files of this site (.docs/index-titles.json and
// .docs/generated/paths.json, fetched on the first order) and the reading history this browser already
// keeps (reading-history.js, scroll-memory.js; read only). Ari's own notes are one key, `acot-ari`:
// {seen: last visit, off: sent home, said: {pool: [used lines]}, gave: [pages offered lately],
// told: [stories told lately],
// sips: {page: {n: times it was still there, at: last asked, k: questions asked}}, asked: last offer of a sip}.
// The second sip: one question about a page finished days ago (a concept from its `echoes`, else its summary),
// answered in the reader's head, then the reminder. No score is kept or shown, only when to ask again.
// A story: a page may carry `story` in its front matter (story_hook.py). Ari opens with one ("Did you hear about ..."),
// and a question about a word of a story gets the story first, then the page when the reader wants to know what happened.
// Loaded by lazy-libs.js where <div id="ari-bar"> is (stage_site.py puts it on the built home page).
// Text the reader types is only ever shown with textContent.
(function () {
  'use strict';
  var DAY = 864e5, NOTES = 'acot-ari';
  function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } }
  function canKeep() { try { localStorage.setItem('acot-ari-t', '1'); localStorage.removeItem('acot-ari-t'); return true; } catch (e) { return false; } }
  var notes = load(NOTES, {});
  function keep() { try { localStorage.setItem(NOTES, JSON.stringify(notes)); } catch (e) { /* blocked storage: Ari forgets */ } }

  // --- what Ari says. A line is used once before any line of its pool comes back. {n} minutes, {t} title.
  var LINES = {
    first: ['Sit anywhere. What are you in the mood for?', 'New face! Pull up a stool. What can I get you?', 'Welcome in. Tell me how long you have, and I\'ll find you something.'],
    back: ['Back again. The usual, or something you\'ve never tried?', 'Good to see you. What\'ll it be?', 'Your stool is free. What are we having?', 'Ah, you. I kept the good mug.', 'You again! I was just wiping this spot. What can I get you?'],
    long: ['Long time! The place still smells the same. What can I get you?', 'There you are. I was starting to dust your stool.'],
    early: ['You\'re early. The kettle and I are barely awake. What\'ll it be?', 'Morning. Something gentle first, or straight to the strong stuff?'],
    late: ['Still up? So am I. Something light, or one last deep one?', 'Late shift. I won\'t tell anyone. What can I get you?'],
    warm: ['"{t}" is still on the counter, {f}% down. Warm it up?', 'You left "{t}" here, {f}% down. I didn\'t touch it.'],
    short: ['{n} minutes. Gone before the cup is cold.', 'This one fits: {n} minutes, no rushing.', '{n} minutes, and you\'ll have something to tell at lunch.', 'A small one, {n} minutes. Small isn\'t weak.', 'Quick, then: {n} minutes.'],
    mid: ['One proper cup, {n} minutes.', '{n} minutes. Put the phone face down.', 'Try this. {n} minutes, and it earns them.', 'I\'d spend your {n} minutes here.'],
    big: ['{n} minutes. Take the comfortable chair.', 'The big mug, then. {n} minutes.', 'That deserves a refill halfway: {n} minutes.'],
    tired: ['Then nothing with homework. {n} minutes, easy going.', 'Say no more. {n} minutes, and nobody will quiz you.', 'Feet up. This one is {n} minutes and starts from the beginning.', 'Rough day? {n} soft minutes.'],
    surprise: ['Close your eyes. Open them. {n} minutes.', 'I shook the shelf and this fell out.', 'You\'d never have asked for this one. That\'s why.', 'House choice. {n} minutes.', 'Trust me on this one.', 'Something from the other end of the shelf.'],
    fresh: ['You haven\'t had this one, I checked.', 'New to you, {n} minutes.', 'Never served you this. Strange, now that I think of it.', 'Not in your history. Let\'s fix that.'],
    topic: ['I have just the thing.', 'That\'s on the second shelf. Here.', 'Good question. Start here.', 'This one, {n} minutes.', 'Somebody wrote that down properly. Here.', 'Ah, that. Yes.'],
    close: ['Nothing exactly like that. This is the closest I have.', 'Not quite what you asked for, but it\'s from the same shelf.', 'I\'m guessing here. Is it something like this?'],
    longer: ['Nothing on that in {m} minutes. This one is {n}.', 'I don\'t have that one as small as {m}. This is {n} minutes.'],
    journey: ['Then don\'t start with a chapter. Start with the story: how somebody ended up doing this, and what they learned first.', 'Begin with the journey. It shows you the whole road before you walk it.', 'I\'d give you the wide view first. {n} minutes, then pick your road.'],
    teach: ['Happy to. Which one?', 'Good day for it. Which door?', 'Pick a field and I\'ll give you its story, not its manual.'],
    none: ['I don\'t have that. I could look in the back?', 'Not on my shelf, sorry. The search knows every word here, if you want to try it.', 'That\'s not something I stock. Want me to search the shelves anyway?'],
    off: ['No window back here. I have servers, statistics and strong opinions about memory.', 'I only know what\'s on these shelves, and that isn\'t.', 'Wrong counter, I\'m afraid. Here it\'s machines, models and numbers.'],
    history: ['Here\'s your tab.', 'I keep a list. Only here, in this browser.', 'You had these.'],
    nohistory: ['Your tab is empty. Read one to the end and I\'ll remember it.', 'Nothing yet. Shall we change that?'],
    resume: ['Here it is, {f}% down. I kept it warm.', 'Right where you left it, {f}% down.', 'Still yours. You stopped {f}% down.'],
    resumelast: ['You had this one open last.', 'This is where you were.'],
    noresume: ['Nothing half finished. Clean counter. Something short instead?', 'You didn\'t leave anything behind. Start with this?'],
    next: ['The next in the series you started.', 'You stopped a series halfway. This is the next step.'],
    again: ['Another, then.', 'Not that one? Fine, this.', 'Picky. I like it.', 'Next on the shelf.'],
    empty: ['That\'s the bottom of that shelf. Something else?', 'I\'m out of those. Try me on something else.'],
    who: ['Ari. I\'m a set of rules with a shelf list and a good memory, not an AI. The memory stays in your browser.', 'No AI back here. A list of every page, what you\'ve read in this browser, and some rules. The glasses are for show.'],
    thanks: ['Any time.', 'Leave the cup, I\'ll get it.', 'My pleasure. Mind the step.'],
    hello: ['Hello yourself. What\'ll it be?', 'Hey. Hungry for something, or just looking?'],
    how: ['The mug is full and nobody has paged me. What can I get you?', 'Can\'t complain. Well, I can, but you came for a drink.'],
    due: ['You had something here {a}. One small question about it?', 'Before you order: a page you had {a} is still on my mind. May I ask you one thing?'],
    askterm: ['In "{t}" there was the word "{w}". What did it mean there?', '"{w}", from "{t}". How would you explain it to the person on the next stool?', 'You met "{w}" in "{t}". What was that again?', 'One question. In "{t}", what did they mean by "{w}"?'],
    askpage: ['"{t}". If I asked you what it was about, in one sentence?', 'You had "{t}" {a}. What stayed with you?', 'Tell me "{t}" as if I had never read it. One sentence is plenty.'],
    think: ['Say it in your head. I\'m drying a glass, no hurry.', 'Out loud or silently, I don\'t listen at doors.', 'Take your time.'],
    show: ['Here\'s what the page says.', 'This is how it was written down.', 'The page put it like this.'],
    typed: ['I can\'t judge that, I\'m only rules. Put it next to this and be your own judge.', 'Nicely said, for all I can tell. Here\'s the page\'s version.'],
    had: ['Then it\'s yours. I\'ll leave it alone for a while.', 'Look at that. It stuck.', 'Good. I\'ll ask again some day, just to be annoying.'],
    gone: ['Happens to everybody. A quick re-read brings most of it back.', 'That\'s what second sips are for. It\'s right here if you want it.', 'No shame in that. The page hasn\'t gone anywhere.'],
    later: ['Another time, then. What can I get you?', 'Fair enough. No questions today.'],
    toosoon: ['You\'ve only just had them. Let them settle for a day, then ask me again.', 'Too fresh to ask. Come back tomorrow and I\'ll be curious.'],
    openfirst: ['Welcome in, sit anywhere. Did you hear about {h}?', 'New face! Before you order: do you know the one about {h}?', 'Pull up a stool. People here are still talking about {h}.'],
    openback: ['Back again! Did I ever tell you about {h}?', 'Good to see you. What story do you want today, the one about {h}?', 'Your stool is free. And you haven\'t heard about {h}, have you?', 'I kept the good mug for you, and a story: {h}.'],
    openlong: ['Long time! You missed the one about {h}.', 'There you are. So much to tell, but first: did you hear about {h}?'],
    openearly: ['You\'re early, the kettle is barely awake. Did you hear about {h}?', 'Morning. Coffee first, or the one about {h}?'],
    openlate: ['Still up? Then you have time for the one about {h}.', 'Late shift. Quiet hour, good hour for a story: {h}.'],
    story: ['Did you hear about {h}?', 'I have one about {h}.', 'Lean in. This one is about {h}.', 'Do you know the one about {h}?', 'Somebody sat right there and told me about {h}.', 'All right: {h}.'],
    remind: ['{w}? Oh, so you heard about {h}?', 'Funny you say {w}. That\'s how it went with {h}.', '{w}! Then you need to hear about {h}.', 'You can\'t say {w} in here without somebody bringing up {h}.', 'Ah, {w}. Has nobody told you about {h}?', 'Every time somebody says {w}, I think of {h}.'],
    shortest: ['The shortest one I have left is about {h}.'],
    samestory: ['Same story, as it happens: {w} is in there too.', 'You already have the right cup for that one: {w} is in it.'],
    keeps: ['Another time, then. What can I get you?', 'Fair enough. A good story keeps.'],
    rest: ['That\'s as far as I tell it. The ending is on the page.', 'I never spoil an ending. It\'s all in the cup.', 'Read it and tell me if you saw it coming.'],
    knows: ['Then you tell it better than I do. The page is here if you want the details again.', 'Ah, it got around. Here\'s the page, or pick another story.'],
    lost: ['I lost the thread there. What can I get you?', 'We were talking about something, weren\'t we? Start me off again.'],
    unknown: ['I don\'t know that word. The search has read every page, I\'ve only read the labels.', 'That one isn\'t on my labels. The search looks inside the pages, try it there.'],
    help: ['Ask me what a word means, tell me how long you have, or say "a story". I\'ll find the cup.', 'You talk, I look along the shelf. A word, a problem, "5 minutes" or "a story" will do.'],
    fine: ['All right. What else can I get you?', 'No problem, the kettle is still on.'],
    nostory: ['No story about that one, sorry. I do have the page.', 'Nobody ever told me a story about that. This is what I have on it.'],
    toldall: ['You\'ve read every story I know. Let me find you something else.', 'You know all my stories by now. Something from the shelf instead?'],
    page: ['Straight to it, then.', 'No small talk. I respect that.', 'Fair. Here it is.'],
    nokeep: ['By the way, this browser won\'t let me keep notes, so I\'ll forget you when you leave. Nothing personal.'],
    broken: ['My shelf list didn\'t arrive. Give me a second and ask again, or use the search.']
  };
  function say(pool, v) {
    var all = LINES[pool], said = notes.said = notes.said || {}, used = said[pool] = (said[pool] || []).filter(function (i) { return i < all.length; });
    var left = all.map(function (_, i) { return i; }).filter(function (i) { return used.indexOf(i) < 0; });
    if (!left.length) { left = all.map(function (_, i) { return i; }).filter(function (i) { return all.length < 2 || i !== used[used.length - 1]; }); said[pool] = used = []; }
    var i = left[Math.floor(Math.random() * left.length)];
    used.push(i); keep();
    return all[i].replace(/^\{w\}/, function () { return v.w.charAt(0).toUpperCase() + v.w.slice(1); }).replace(/\{(\w)\}/g, function (_, k) { return v && v[k] !== undefined ? v[k] : ''; }).replace(/\b1 minutes/g, '1 minute');
  }

  // --- the shelf
  var shelf = null, shelving = null;
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function fetchShelf() {
    if (!shelving) shelving = Promise.all([getJSON('./.docs/index-titles.json'), getJSON('./.docs/generated/paths.json').catch(function () { return {}; })])
      .then(function (d) { shelf = stock(d[0], d[1]); return shelf; }).catch(function (e) { shelving = null; throw e; });
    return shelving;
  }
  var STOP = Object.create(null);   // no inherited names: "constructor" is a word like any other
  ('a an the is are was were be been am i im ive id me my mine you your we us our it its this that these those of to in on for and or with at by from as so if not no do does did can could would should will have has had having got get gets give want wants like need please some something anything thing things about how what why when which who where whats let lets tell show teach explain understand learn learning read reading page pages know just really maybe bit little more much many today now there here one up out make makes making cup coffee tea brew order bring serve between good nice fun useful work works program code guy hey hi hello too very any all into than then them they he she his her best write mean means use using start heard hear vs versus difference compare compared comparison theorem definition meaning tutorial intro introduction example examples never dont doesnt didnt havent cant wont isnt else').split(' ').forEach(function (w) { STOP[w] = 1; });
  function stem(w) {
    if (w === 'caches') return 'cache';
    if (/ing$/.test(w) && w.length > 5) return w.slice(0, -3);
    if (/(ss|sh|ch|x|z)es$/.test(w)) return w.slice(0, -2);
    return w.length > 3 && /s$/.test(w) && !/(ss|[^pc]us|is)$/.test(w) ? w.slice(0, -1) : w;
  }
  function toks(s) { return (String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['\u2019]/g, '').match(/[a-z0-9]+/g) || []).filter(function (w) { return !STOP[w] && w.length > 1 && !/^\d+$/.test(w); }).map(stem).filter(function (w) { return !STOP[w]; }); }
  // what readers say -> what the pages say
  var SAME = Object.assign(Object.create(null), { container: 'docker containerd', docker: 'container', pending: 'pend queue', stuck: 'pend queue', slow: 'performance benchmark', fast: 'performance benchmark', gpu: 'nvidia cuda', ai: 'llm neural deep',
    llm: 'inference transformer', transformer: 'sequence llm', stat: 'statistic probability', math: 'statistic probability', k8: 'kubernete', kube: 'kubernete', pod: 'kubernete', job: 'slurm', cluster: 'hpc slurm', supercomputer: 'hpc hpl',
    ram: 'memory', crash: 'oom failure', hot: 'temperature', heat: 'temperature', overheat: 'temperature', password: 'ldap directory', login: 'ldap ssh directory', overfitt: 'bias variance', overfit: 'bias variance', picture: 'image', photo: 'image', vision: 'image convolution',
    list: 'python', tuple: 'python', dictionary: 'python', decorator: 'function python', loop: 'iteration python', accurate: 'accuracy paradox', useless: 'paradox mislead', undo: 'git', commit: 'git', branch: 'git', merge: 'git', thread: 'openmp parallel', disk: 'storage', file: 'permission', interview: 'question', relu: 'sigmoid activation', backpropagation: 'gradient sigmoid', backprop: 'gradient sigmoid', netmask: 'mask', regression: 'supervised', window: 'function sql', average: 'middle', sql: 'flat', spark: 'pyspark' });
  var PHRASES = [[/\bp[- ]?values?\b/g, ' hypothesis '], [/\bout of memory\b/g, ' oom memory '], [/\bchat ?gpt\b/g, ' llm '], [/\brace conditions?\b/g, ' race '], [/\bpermission denied\b/g, ' permission '], [/\b(sub)?net ?masks?\b/g, ' mask '], [/\bcommand line\b|\bterminal\b/g, ' command '], [/\bhard ?drives?\b/g, ' disk '], [/\bk8s\b/g, ' kubernetes ']];
  function area(p) { var s = p.path.split('/'); return s[0] === 'fields' ? s[1] : s[0]; }
  function stock(titles, paths) {
    var all = titles.filter(function (p) { return p.min && p.path !== 'references/glossary.md'; }), by = {}, df = Object.create(null);
    all.forEach(function (p) {
      by['/' + p.path.replace(/\.md$/, '')] = p;
      p.name = p.name || (p.type && !/^credits$/i.test(p.title) ? p.title : p.label);  // no metadata: the menu's name is the safe one
      p.f = { t: toks(p.name + ' ' + p.label), g: toks((p.tags || []).concat(p.domains || []).join(' ').replace(/-/g, ' ')), u: toks(p.path.replace(/\/README\.md$|\.md$/, '').split('/').pop()), d: toks(p.desc), s: [], h: p.story ? toks(p.story.hook) : [] };
      if (p.story) p.story.words = (p.story.terms || []).map(function (t) { var w = toks(t); p.f.s = p.f.s.concat(w); return { term: t, w: w }; }).filter(function (x) { return x.w.length; });
      var seen = {};
      ['t', 'g', 'u', 'd', 's', 'h'].forEach(function (k) { p.f[k].forEach(function (w) { seen[w] = 1; }); });
      Object.keys(seen).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
    });
    return { all: all, ready: all.filter(function (p) { return !p.draft; }), by: by, df: df, paths: paths };
  }
  function route(p) { return '/' + p.path.replace(/\.md$/, ''); }
  function kinds(p) { return [].concat(p.type || []); }
  function readAt(p) { return load('acot-read', {})[route(p)]; }
  // a page in the middle of a series the reader has not begun: its first unread step, else null
  function firstStep(p) {
    var e = shelf.paths[route(p).slice(1)], read = load('acot-read', {});
    if (!e || e.route === undefined || e.pos === 1 || area(p) === 'tips') return null;  // tips are numbered, but no series
    var s = shelf.paths['@routes'][e.route].steps.filter(function (x) { return !read['/' + x.path]; })[0];
    var q = s && shelf.by['/' + s.path];
    return q && q !== p ? { page: q, pos: e.pos, total: e.total } : null;
  }

  // --- hearing an order
  var FIELDS = [['The sysadmin\'s seat', 'sysadmin-journey', /linux|sysadmin|system admin|servers?\b/], ['Slurm', 'slurm-admin-journey', /slurm|schedul/], ['Kubernetes', 'kubernetes-journey', /kube|k8s|\bpods?\b/],
    ['Statistics', 'data-scientist-journey', /statist|probabilit|data scien/], ['Machine learning', 'machine-learning-journey', /machine learning|\bml\b/], ['Deep learning', 'deep-learning-journey', /deep learning|neural/],
    ['Chatbots and LLMs', 'llm-engineer-journey', /\bllms?\b|chat ?gpt|generative|chatbots?|language model|\bai\b/], ['Images', 'image-processing-journey', /\bimages?\b|vision|photos?|pictures?/], ['', 'devops-journey', /devops|ansible|automation/],
    ['', 'performance-engineering-journey', /benchmark|performance/], ['', 'parallel-programmer-journey', /parallel|openmp|\bmpi\b/], ['', 'security-journey', /security/], ['', 'cluster-network-journey', /network/],
    ['', 'cluster-reliability-journey', /reliab/], ['', 'hpc-career-journey', /\bhpc\b|supercomput/], ['', 'systems-programmer-journey', /operating system|\bos\b|memory/]];
  function journey(name) { return shelf.ready.filter(function (p) { return p.path.slice(-(name.length + 3)) === name + '.md'; })[0]; }
  function edits(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j;
      if (i > 1) for (j = 2; j <= b.length; j++) if (a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[a.length][b.length];
  }
  function spell(w) {
    if (!shelf.df[w] && /s$/.test(w) && shelf.df[w.slice(0, -1)]) return w.slice(0, -1);   // MPIs
    if (shelf.df[w] || SAME[w] || w.length < 5) return w;
    var far = w.length >= 8 ? 2 : 1, best = null, bd = far + 1;
    Object.keys(shelf.df).forEach(function (v) { if (v[0] === w[0] && Math.abs(v.length - w.length) <= far) { var d = edits(w, v); if (d < bd || (d === bd && shelf.df[v] > shelf.df[best])) { best = v; bd = d; } } });
    return bd <= far ? best : w;
  }
  function hear(text) {
    var s = ' ' + text.toLowerCase().replace(/[\u2019']/g, '').replace(/[?!.,;:"]/g, ' ') + ' ', o = {};
    function take(re, f) { var m = s.match(re); if (m) { s = s.replace(re, ' '); f(m); } }
    take(/\bwho are you\b|\bare you (an? )?(real |human|ai|bot|robot|person|chatgpt)[a-z ]*|\bwhats your name\b/, function () { o.chat = 'who'; });
    take(/\bhow are you\b|\bhows it going\b/, function () { o.chat = 'how'; });
    take(/\b(thanks|thank you|cheers|bye|goodbye)\b/, function () { o.chat = 'thanks'; });
    take(/\b(hello|hi|hey|good (morning|evening|afternoon))\b/, function () { o.chat = o.chat || 'hello'; });
    take(/\bwhat (did|have) i (read|had|have)\b|\bmy tab\b|\bhistory of my reading\b/, function () { o.cmd = 'history'; });
    take(/^\s*(i need |can you )?help( me)?\s*$|\bwhat (can|do) you (do|have|know|serve|offer|sell)\b|\bhow does this work\b|^\s*what is this\s*$/, function () { o.chat = 'help'; });
    take(/\b(second sip|(ask|test|quiz) me|what (have|did) i forg[eo]t\w*|do i (still )?remember)\b.*/, function () { o.cmd = 'sip'; });
    take(/\b(continue|carry on|where was i|where i left( off)?|pick up where)\b/, function () { o.cmd = 'resume'; });
    take(/\b(what (should|do|can) i read )next\b|^\s*next\s*$/, function () { o.cmd = 'next'; });
    take(/\b(no|not|without|(dont|do not) (want|need|like)( to hear)?) (an? |any |the |your |more )*(story|stories|tales?)\b/, function () { o.page = o.nostory = true; });
    take(/\b(just |only |give me |show me |open )*(the |a |that )?page( about| on| for| please)?(?= )(?! (cache|fault|table|size)s?\b)/, function () { o.page = o.paged = true; });
    take(/\b(anything but|except|not|without|no) (?:about |on |from |in |with )?([a-z0-9]+)\b/, function (m) { if (/^(read|seen|had)$/.test(m[2])) o.fresh = true; else if (!STOP[m[2]]) o.not = stem(m[2]); });
    take(/\b(surprise me|surprise|random|(im |i am )?bored|anything|whatever|you choose|you pick)\b/, function () { o.cmd = o.cmd || 'surprise'; });
    take(/\b(havent|have not|not|never) (read|seen|had)( yet| before)?\b|\bunread\b|\b(something )?new to me\b|\bsomething new\b/, function () { o.fresh = true; });
    take(/\b(\d+|five|ten|fifteen|twenty|thirty|half an?|an?) ?(minutes?|mins?|hour)\b/, function (m) { var k = m[1].split(' ')[0]; o.max = +k || { five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, half: 30, a: 60, an: 60 }[k]; });
    take(/\b(short|quick|small) (?=(story|tale)\b)/, function () { o.brief = true; });   // a short story is the shortest one, not "5 minutes"
    take(/\b(short|quick|small|tiny|espresso|sip)\b/, function () { o.max = Math.min(o.max || 5, 5); });
    take(/\b(tired|exhausted|sleepy|(long|rough|hard) day|easy|light|relax\w*|brain is \w+|sad|stressed)\b/, function () { o.tired = true; });
    take(/\b(long|deep dive|deep one|(something |go )?deep(er)?(?! learning)|big one|proper)\b/, function () { o.min = 12; });
    take(/\b(teach me|(want|like|how|help me|trying) to (learn|start|get into|become)|learn|become an?|get into|im new to|new to|where do i start|start with|beginner|from (zero|scratch)|like im (new|five|5)|im new)\b/, function () { o.learn = true; });
    take(/\b(another |one more )?((funny|scary|spooky|sad|good|nice|great|real|true|interesting|new|bedtime|horror|best|favou?rite) )*(story|stories|tales?)\b/, function () { o.story = true; });
    PHRASES.forEach(function (r) { s = s.replace(r[0], r[1]); });
    o.rest = s; o.topic = [];
    toks(s).forEach(function (w) { w = spell(w); if (o.topic.indexOf(w) < 0) o.topic.push(w); });
    return o;
  }
  function find(o) {
    var N = shelf.all.length, idf = function (w) { return Math.log(1 + N / (shelf.df[w] || 0.5)); };
    var total = o.topic.reduce(function (n, w) { return n + idf(w); }, 0);
    function at(p, w) { var f = p.f; return (f.t.indexOf(w) >= 0 ? 3 : 0) + (f.g.indexOf(w) >= 0 ? 2 : 0) + (f.u.indexOf(w) >= 0 ? 1.5 : 0) + (f.d.indexOf(w) >= 0 || f.s.indexOf(w) >= 0 || f.h.indexOf(w) >= 0 ? 1 : 0); }
    return shelf.ready.map(function (p) {
      var s = 0, hit = 0, named = false, own = false;
      o.topic.forEach(function (w) {
        var a = at(p, w) * idf(w), v = at(p, w);
        if (v >= 1.5) own = true;
        (SAME[w] || '').split(' ').forEach(function (x) { if (x) { var b = at(p, x); if (0.6 * b * idf(x) > a) { a = 0.6 * b * idf(x); v = b; } } });
        if (a) { hit += idf(w); s += a; if (v >= 1.5 || (v && shelf.df[w] <= 3)) named = true; }  // a rare word in the summary counts too
      });
      var cover = total ? hit / total : 0;
      s *= cover;
      if (o.not && at(p, o.not)) s = 0;
      if (o.max && p.min > o.max) s *= Math.max(0.2, 1 - 0.12 * (p.min - o.max));
      if (o.learn) s *= p.level === 'beginner' ? 1.5 : p.level === 'advanced' ? 0.6 : 1;
      if (p.level === 'advanced') s *= 0.85;
      if (p.min > 25) s *= 0.5;
      if (p.min < 3) s *= 0.7;
      if (o.fresh && readAt(p)) s = 0;
      return { p: p, s: s, cover: cover, named: named, own: own };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s || (a.p.path < b.p.path ? -1 : 1); });
  }
  function about(p, w) { return ['t', 'g', 'u', 'd'].some(function (k) { return p.f[k].indexOf(w) >= 0; }); }
  // a pick by dice: first the area, then the page, so one big room does not win every time
  function dice(ok) {
    var gave = notes.gave || [], lastArea = notes.area;
    var tries = [function (p) { return !readAt(p) && gave.indexOf(route(p)) < 0; }, function (p) { return gave.indexOf(route(p)) < 0; }];
    for (var i = 0; i < tries.length; i++) {
      var rooms = {};
      shelf.ready.forEach(function (p) {
        if (!p.type || !ok(p) || !tries[i](p) || firstStep(p) || /^quick guide|- overview$|cheat ?sheet/i.test(p.name) || kinds(p).join() === 'reference') return;
        (rooms[area(p)] = rooms[area(p)] || []).push(p);
      });
      var names = Object.keys(rooms).filter(function (a, _, l) { return l.length < 2 || a !== lastArea; });
      if (names.length) { var a = names[Math.floor(Math.random() * names.length)]; notes.area = a; return rooms[a][Math.floor(Math.random() * rooms[a].length)]; }
    }
    return null;
  }
  function size(p) { return p.min <= 5 ? 'short' : p.min <= 12 ? 'mid' : 'big'; }

  // --- the second sip
  var WAIT = [3, 7, 21, 60, 120], sip = null;   // days before a page is asked about: first time, then each time it was still there
  function dueAt(r, read) {
    var s = (notes.sips || {})[r], days = !s ? WAIT[0] : s.gone ? 2 : WAIT[Math.min(s.n, WAIT.length - 1)];
    return Math.max(read, s ? s.at : 0) + days * DAY;
  }
  function sips(ok) {   // finished pages, the longest overdue first; ok(route) says which count
    var read = load('acot-read', {}), now = Date.now();
    return Object.keys(read).filter(function (r) { return ok(r, read[r]); }).map(function (r) { return { r: r, at: read[r], due: dueAt(r, read[r]) }; })
      .sort(function (a, b) { return a.due - b.due; }).filter(function (x) { return now - Math.max(x.at, ((notes.sips || {})[x.r] || {}).at || 0) >= DAY; });
  }
  function pourSip() {
    var had = sips(function (r) { return shelf.by[r] && !shelf.by[r].draft && (shelf.by[r].asks || shelf.by[r].desc); });
    if (!had.length) return Object.keys(load('acot-read', {})).length ? { line: say('toosoon'), cups: [], chips: [['Surprise me', 'surprise me']] } : { line: say('nohistory'), cups: [], chips: [['I have 5 minutes', 'I have 5 minutes']] };
    var x = had[0], p = shelf.by[x.r], terms = Object.keys(p.asks || {}), k = ((notes.sips || {})[x.r] || {}).k || 0, w = terms[k % (terms.length || 1)];
    sip = { r: x.r, p: p, text: w ? w + ': ' + p.asks[w] : p.desc };
    return { line: say(w ? 'askterm' : 'askpage', { t: p.name, w: w, a: ago(x.at) }) + ' ' + say('think'), cups: [], chips: [['Show me', '@show'], ['Another time', '@later']] };
  }
  function reveal(pool) { return { line: say(pool), note: sip.text, cups: [], chips: [['Still had it', '@had'], ['It was gone', '@gone']] }; }
  function settle(kept) {
    var all = notes.sips = notes.sips || {}, s = all[sip.r] || { n: 0, k: 0 }, p = sip.p;
    all[sip.r] = kept ? { n: s.n + 1, k: s.k + 1, at: Date.now() } : { n: 0, k: s.k, at: Date.now(), gone: 1 };   // gone: the same question again, soon
    sip = null; keep();
    return kept ? { line: say('had'), cups: [], chips: [['One more', '@sip'], ['Something new to me', 'something new to me']] } : { line: say('gone', {}), cups: [{ p: p }], chips: [['One more', '@sip']] };
  }

  // --- stories. told: the one on the counter, waiting for "what happened?"
  var told = null, served = null, opening = [];   // served: the story whose page was just handed over
  //    // opening: [[route, hook]] written into the page, for the greeting
  var GOON = /^(yes|yeah|yep|yup|sure|ok|okay|please|no|nope|never|really|and|go on|go ahead|continue|tell me|tell me more|more|why|how|how come|what|what happened|then what|and then|so what happened|what was it|do tell|(no )?i (havent|didnt|have not|did not)( heard?)?( (of|about) (it|that))?|never heard( (of|about) (it|that))?|no (what happened|tell me|go on))( then| please)?$/;
  var NOTNOW = /^(no thanks?|no thank you|not now|not today|later|skip|skip it|stop|never ?mind|another time|not interested|boring|pass)$/;
  var ASKED = [['What happened?', '@tell'], ['Just the page', '@page'], ['Another story', '@story']];
  function heard(r) { return (notes.told || []).indexOf(r) >= 0; }
  function remember(r) { notes.told = (notes.told || []).filter(function (x) { return x !== r; }).concat(r).slice(-200); keep(); }
  // what is left of `list` (r gives the route): not read yet, and one told before only when all the others were told too
  function freshOf(list, r) {
    var read = load('acot-read', {}), left = list.filter(function (x) { return !read[r(x)]; }), un = left.filter(function (x) { return !heard(r(x)); });
    if (un.length || left.length < 2) return un.length ? un : left;
    return left.sort(function (a, b) { return notes.told.indexOf(r(a)) - notes.told.indexOf(r(b)); }).slice(0, Math.ceil(left.length / 2));
  }
  // what a plain "yes" means now: 'where was I' (warm it up?), '@sip' (may I ask you?), '@search' (shall I look in the back?), '@field' (which one?)
  var asked = null, YES = /^\s*(yes|yeah|yep|yup|sure|ok|okay|please|yes please|go on|go ahead|why not|of course)\s*[.!]*\s*$/i, NO = /^\s*(no|nope|nah)\s*[.!]*\s*$/i;
  // typed while a story is on the counter, or right after it: 'on' (tell it), 'page', 'other', 'knows', 'no', or null for a new order
  var CHAT = Object.create(null);
  'yes yeah yep no nope ok okay sure please haha hahaha lol cool wow nice hmm oh ah really seriously and then but story end ended ending finish finished happen problem wrong cause reason answer fix fixed solve solved solution rest whole give up'.split(' ').forEach(function (w) { CHAT[w] = CHAT[stem(w)] = 1; });
  var KNOWS = /\b(i )?(already )?(know|knew|heard|read|seen)( about| of)? (it|that|this)( one| story)?( already| before)?$|\balready (know|knew|heard|read|told)\b/;
  function reply(t, x) {
    if (t.charAt(0) === '@') return { '@tell': 'on', '@page': 'page', '@story': 'other' }[t] || null;
    t = t.toLowerCase().replace(/[\u2019']/g, '').replace(/[?!.,;:"\u2026]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (NOTNOW.test(t)) return 'no';
    if (/^(no |ok |yes |please )*(another|another (one|story)|one more|(something|anything) (else|different)|a different (one|story)|(the )?next( one)?|again)( please)?$/.test(t)) return 'other';
    if (GOON.test(t)) return 'on';
    if (/\b(never|havent|have not|dont|do not|didnt|did not) (ever )?(heard?|know|read|seen?)\b/.test(t) && !hear(t).topic.length) return 'on';
    if (KNOWS.test(t) && !/\b(not|never|havent|dont|didnt)\b/.test(t)) return 'knows';
    var o = hear(t), real = o.topic.filter(function (w) { return !CHAT[w]; });
    // "who is Tariq", "was it the cable": asked in the past tense with the story's own words (its terms are questions of their own)
    if (x && /\b(who|was|were|did|had)\b/.test(t)) {
      var its = toks(x.p.story.hook + ' ' + x.p.story.tell);
      real = real.filter(function (w) { return its.indexOf(w) < 0 || x.p.f.s.indexOf(w) >= 0; });
    }
    if (/\b(some|any)thing else\b|\banother (one|story)\b/.test(t) && !real.length) return 'other';
    if (o.paged && !real.length) return 'page';
    if (o.nostory && !real.length) return 'no';
    if (o.story && !real.length) return /\b(the|that|this|your|whole) (whole |rest of the )?(story|tale)\b/.test(t) ? 'on' : null;
    if (real.length || o.cmd || o.chat || o.max || o.min || o.tired || o.learn || o.fresh || o.not || !/[a-z]/.test(t)) return null;
    if (!o.topic.length && !/\b(it|that|he|she|they|him|her|who|happen\w*|end\w*|story|problem|wrong|cause|reason|answer|rest|fix\w*|did)\b/.test(t)) return null;   // "something nice to read" is an order
    return 'on';   // "how did it end", "tell me about it", "haha": nothing in it but the story
  }
  function begin(p, pool, term, o) {
    told = { p: p, term: term, o: o }; remember(route(p));
    return { line: say(pool, { h: p.story.hook, w: term }), cups: [], chips: ASKED };
  }
  function anyStory(o) {
    var all = freshOf(shelf.ready.filter(function (p) { return p.story && !(o.not && about(p, o.not)); }), route);
    if (!all.length) return byDice({ fresh: true }, 'toldall');
    var fit = all.filter(function (p) { return !(o.max && p.min > o.max) && !(o.min && p.min < o.min); });
    if (o.brief || (o.max && !fit.length)) return begin(all.sort(function (a, b) { return a.min - b.min; })[0], 'shortest');
    if (!fit.length) fit = all;
    return begin(fit[Math.floor(Math.random() * fit.length)], 'story');
  }
  // the unread story that has the word asked about: its terms must make up most of the question. {p, term} or null
  function storyOn(o) {
    var N = shelf.all.length, best = [], top = 0;
    function weight(l) { return l.reduce(function (n, w) { return n + Math.log(1 + N / (shelf.df[w] || 0.5)); }, 0); }
    shelf.ready.forEach(function (p) {
      if (!p.story || readAt(p) || (o.not && about(p, o.not))) return;
      var hit = {}, term = null, most = 0;
      p.story.words.forEach(function (t) {
        if (!t.w.every(function (w) { return o.topic.indexOf(w) >= 0; })) return;
        t.w.forEach(function (w) { hit[w] = 1; });
        if (t.w.length > most) { most = t.w.length; term = t.term; }
      });
      var c = weight(Object.keys(hit)) / weight(o.topic);
      if (c < 0.6 || c < top - 0.01) return;
      if (c > top + 0.01) { best = []; top = c; }
      best.push({ p: p, term: term });
    });
    return best.length ? freshOf(best, function (x) { return route(x.p); })[0] : null;
  }
  function serve(x, line) {   // the page, and what ties it to the word that was asked about
    var step = firstStep(x.p), cups = [{ p: x.p, why: x.term && x.term + ' is in there' }];
    if (step) cups.push({ p: step.page, why: 'the story is part ' + step.pos + ' of ' + step.total + '; this is where that series starts for you' });
    if (x.o) { lastOrder = x.o; x.o.asked = true; }
    served = x;
    return { line: line, cups: cups, chips: [['Another story', '@story']].concat(x.o ? [['Something else on it', '@again']] : []) };
  }

  // --- answering: {line, cups: [{p, why}], chips: [[label, order]]}
  var OFF = /\b(weather|rain\w*|sun(ny)?|football|soccer|sports?|match|food|pizza|burger|recipe|cook\w*|movies?|films?|music|songs?|politics|elections?|news|stocks?|bitcoin|crypto|horoscope|love|girlfriend|boyfriend|joke|jokes|beer|wine|whisky|holiday|travel|car|cars)\b/;
  var MORE = [['Another one', '@again'], ['Something shorter', 'something short'], ['Something deeper', 'a deep dive']];
  function pour(p, pool, v) { v = v || {}; v.n = p.min; v.t = p.name; return { line: say(pool, v), cups: [{ p: p }], chips: MORE }; }
  function byDice(o, pool) {
    var p = dice(function (q) {
      if (o.not && about(q, o.not)) return false;
      if (o.tired) return q.min <= (o.max || 6) && (q.level === 'beginner' || kinds(q).indexOf('journey') >= 0);
      if (o.min) return q.min >= Math.max(o.min, (o.max || 0) / 2) && q.min <= Math.max(25, o.max || 0);
      if (o.max) return q.min <= o.max && q.min > (o.max > 5 ? o.max / 2 : 1);
      return q.min >= 2 && q.min <= 13 && q.level !== 'advanced';
    });
    return p ? pour(p, pool || size(p)) : { line: say('empty'), cups: [], chips: [] };
  }
  var lastOrder = null, tapped = false;
  function answer(text) {
    if (sip) {
      if (text === '@show') { sip.shown = true; return reveal('show'); }
      if (text === '@had' || text === '@gone') return settle(text === '@had');
      if (text === '@later' || /^\s*(no|nope|skip|later|never ?mind|not now|another time|stop)\b/i.test(text)) { sip = null; return { line: say('later'), cups: [], chips: [] }; }
      var other = hear(text);   // "surprise me" is an order; "a random forest" is an answer
      if (text.charAt(0) !== '@' && !sip.shown && !tapped && !(other.cmd && !other.topic.length)) { sip.shown = true; return reveal('typed'); }   // an answer typed to the question
      if (text !== '@sip') sip = null;
    }
    var x = told, had = served, ask = asked; told = served = asked = null;
    if (ask === '@field' && text.charAt(0) !== '@' && FIELDS.some(function (f) { return f[2].test(text.toLowerCase()); })) text = 'teach me ' + text;
    else if (ask && ask !== '@field' && NO.test(text)) return { line: say(ask === '@sip' ? 'later' : 'fine'), cups: [], chips: [['Tell me a story', '@story'], ['Surprise me', 'surprise me']] };
    else if (ask === '@sip' && YES.test(text)) return pourSip();
    else if (ask === '@field' && YES.test(text)) text = 'teach me';
    else if (ask === 'where was I' && YES.test(text)) text = ask;
    var said = tapped && text.charAt(0) !== '@' ? null : reply(text, x || had);   // a tapped order is an order
    if (said === 'other' && (x || had || text === '@story')) return anyStory({});
    if (said === 'other' && text.charAt(0) !== '@') text = '@again';
    if (x && said === 'on') return serve(x, x.p.story.tell);
    if (x && said === 'page') return serve(x, say('page'));
    if (x && said === 'knows') return serve(x, say('knows'));
    if (x && said === 'no') return { line: say('keeps'), cups: [], chips: [] };
    if (had && (said === 'on' || said === 'page')) return serve(had, say('rest'));
    if ((had && said === 'knows') || said === 'no') return { line: say('keeps'), cups: [], chips: [['Surprise me', 'surprise me']] };
    if (/^@(tell|page)$/.test(text)) return anyStory({});
    if (said === 'on') return { line: say('lost'), cups: [], chips: [['Tell me a story', '@story'], ['Surprise me', 'surprise me']] };
    if (text === '@later') return { line: say('later'), cups: [], chips: [] };
    if (text === '@sip' || /^@(show|had|gone)$/.test(text)) return pourSip();
    if (text === '@again' && lastOrder) { var a = answer.run(lastOrder); if (a.cups.length) a.line = say('again'); return a; }
    if (text === '@again') text = 'surprise me';
    var o = hear(text);
    if (!o.chat) lastOrder = o;
    return answer.run(o);
  }
  answer.run = function (o) {
    var plain = !o.topic.length, r;
    if (o.chat && plain && !o.cmd && !o.story) return { line: say(o.chat), cups: [], chips: [] };
    if (o.cmd === 'sip') return pourSip();
    if (o.cmd === 'history') {
      var read = load('acot-read', {});
      r = Object.keys(read).filter(function (k) { return shelf.by[k]; }).sort(function (a, b) { return read[b] - read[a]; }).slice(0, 3);
      return r.length ? { line: say('history'), cups: r.map(function (k) { return { p: shelf.by[k], why: ago(read[k]) }; }), chips: [['Something new to me', 'something new to me']] }
        : { line: say('nohistory'), cups: [], chips: [['I have 5 minutes', 'I have 5 minutes']] };
    }
    if (o.cmd === 'resume') {
      var pos = load('aCupOfTea-pos', {}), last = load('acot-last', null);
      r = Object.keys(pos).filter(function (k) { return shelf.by[k]; }).sort(function (a, b) { return pos[b].t - pos[a].t; })[0];
      if (r) return { line: say('resume', { f: Math.max(1, Math.round(100 * pos[r].f)) }), cups: [{ p: shelf.by[r] }], chips: [['Something else', 'surprise me']] };
      if (last && shelf.by[last.route]) return { line: say('resumelast'), cups: [{ p: shelf.by[last.route] }], chips: [['Something else', 'surprise me']] };
      return byDice({ max: 5 }, 'noresume');
    }
    if (o.cmd === 'next' && plain) {
      var had = load('acot-read', {});
      r = Object.keys(had).sort(function (a, b) { return had[b] - had[a]; }).map(function (k) { return shelf.paths[k.slice(1)]; })
        .filter(function (e) { return e && e.next && !had['/' + e.next.path] && shelf.by['/' + e.next.path] && !shelf.by['/' + e.next.path].draft; })[0];
      return r ? pour(shelf.by['/' + r.next.path], 'next') : byDice({ fresh: true }, 'fresh');
    }
    if (o.learn) {
      var f = FIELDS.filter(function (x) { return x[2].test(o.rest); })[0], j = f && journey(f[1]);
      if (j && !readAt(j)) return pour(j, 'journey');
      if (plain) asked = '@field';
      if (plain) return { line: say('teach'), cups: [], chips: FIELDS.filter(function (x) { return x[0]; }).map(function (x) { return [x[0], 'teach me ' + ({ 'The sysadmin\'s seat': 'linux', 'Chatbots and LLMs': 'llms' }[x[0]] || x[0].toLowerCase())]; }) };
    }
    if (plain && o.nostory) return { line: say('keeps'), cups: [], chips: [] };
    if (plain && o.story) return anyStory(o);
    if (plain) return byDice(o, o.tired ? 'tired' : o.fresh ? 'fresh' : o.cmd === 'surprise' && !o.max && !o.min ? 'surprise' : o.max || o.min ? null : 'surprise');
    // a word that belongs to a story gets the story first (not for "in 5 minutes", "teach me" and the like: those want a page);
    // no teasing twice: what happened if it was the last one told, just the page if that was served already
    var tale = (o.story || !(o.max || o.min || o.tired || o.learn || o.fresh)) && !(o === lastOrder && o.asked) && storyOn(o);
    if (tale) {
      var at = route(tale.p); tale.o = o;
      if (o.page) return serve(tale, say('page'));
      if ((notes.gave || []).slice(-4).indexOf(at) >= 0) return serve(tale, say('samestory', { w: tale.term }));
      return (notes.told || []).slice(-1)[0] === at ? serve(tale, tale.p.story.tell) : begin(tale.p, 'remind', tale.term, o);
    }
    // a topic
    var hits = find(o), gave = notes.gave || [], strong = hits.filter(function (x) { return x.named && x.cover >= 0.6; });
    var sure = strong.length > 0, list = sure ? strong : hits.filter(function (x) { return x.own && x.cover >= 0.4; });
    // short on request: a page on the topic that fits, if there is one; only else is it "nothing that short"
    var fits = o.max ? list.filter(function (x) { return x.own && x.p.min <= o.max; }) : [];
    if (fits.length) list = fits;
    if (!list.length) return { line: say(o.topic.some(function (w) { return shelf.df[w] || SAME[w]; }) && !OFF.test(o.rest) ? 'none' : OFF.test(o.rest) ? 'off' : 'unknown'), search: true, cups: [], chips: [['Search the shelves', '@search'], ['Surprise me', 'surprise me']] };
    var rest = list.filter(function (x) { return gave.indexOf(route(x.p)) < 0; }), top = (o === lastOrder && o.asked && rest.length ? rest : list)[0].p;
    // the best page is a story page and one of its words was said ("ansible vault"): the story goes first here too
    var own = !o.asked && !o.page && !(o.max || o.min || o.tired || o.learn || o.fresh) && top.story && !readAt(top) && !heard(route(top)) &&
      top.story.words.filter(function (t) { return t.w.every(function (w) { return o.topic.indexOf(w) >= 0; }); })[0];
    if (own) return begin(top, 'remind', own.term, o);
    if (o === lastOrder && o.asked && !rest.length) return { line: say('empty'), cups: [], chips: [['Search the shelves', '@search']] };
    o.asked = true;
    var step = firstStep(top), out = { cups: [{ p: top }], chips: [['Another one', '@again'], ['Search the shelves', '@search']] };
    out.line = o.max && top.min > o.max ? say('longer', { m: o.max, n: top.min }) : say(o.story && sure ? 'nostory' : sure ? 'topic' : 'close', { n: top.min });
    if (step) out.cups.push({ p: step.page, why: 'the first one is part ' + step.pos + ' of ' + step.total + '; this is where that series starts for you' });
    else if (!sure && list[1] && list[1].s > 0.6 * list[0].s) out.cups.push({ p: list[1].p, why: 'or this' });
    return out;
  };
  function ago(t) {
    var d = Math.floor((new Date().setHours(24, 0, 0, 0) - t) / DAY);
    return d < 1 ? 'today' : d < 2 ? 'yesterday' : d < 14 ? d + ' days ago' : d < 60 ? Math.round(d / 7) + ' weeks ago' : Math.round(d / 30) + ' months ago';
  }

  // --- the counter
  var ORDERS = [['Tell me a story', '@story'], ['I have 5 minutes', 'I have 5 minutes'], ['I\'m tired', 'I\'m tired'], ['Surprise me', 'surprise me'], ['Where was I?', 'where was I'], ['Something new to me', 'something new to me'], ['What did I have?', 'what did I have'], ['A second sip', '@sip'], ['Teach me a field', 'teach me']];
  var NEEDS = { 'where was I': ['acot-last', 'aCupOfTea-pos'], 'what did I have': ['acot-read'], '@sip': ['acot-read'] };   // no button for a history that is not there
  function orders() { return ORDERS.filter(function (c) { return !NEEDS[c[1]] || NEEDS[c[1]].some(function (k) { return Object.keys(load(k, {})).length; }); }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function chips(box, list, order) {
    list.forEach(function (c) { var b = el('button', 'ari-chip', c[0]); b.type = 'button'; b.addEventListener('click', function () { order(c[1], c[0], b); }); box.appendChild(b); });
  }
  function cup(c) {
    var a = el('a', 'ari-cup'); a.href = '#' + route(c.p);
    a.appendChild(el('b', '', c.p.name));
    a.appendChild(el('span', 'ari-meta', [c.p.min + ' min', c.p.level, area(c.p).replace(/-/g, ' '), c.why].filter(Boolean).join(' \u00b7 ')));
    return a;
  }
  function greeting() {
    var now = Date.now(), h = new Date().getHours(), last = load('acot-last', null), at = last && load('aCupOfTea-pos', {})[last.route];
    if (at && at.f >= 0.05 && at.f < 0.95) return { line: say('warm', { t: last.title, f: Math.round(100 * at.f) }), go: last.route };
    // a page is due for a second sip: offered at most once a day, and only as an offer
    var old = now - (notes.asked || 0) > DAY && sips(function (r, t) { return dueAt(r, t) <= now; })[0];
    if (old) { notes.asked = now; return { line: say('due', { a: ago(old.at) }), sip: true }; }
    var pool = !notes.seen && !last ? 'first' : now - (notes.seen || now) > 21 * DAY ? 'long' : h >= 23 || h < 4 ? 'late' : h < 8 ? 'early' : 'back';
    var one = freshOf(opening.slice(), function (x) { return x[0]; });
    if (one.length) { one = one[Math.floor(Math.random() * one.length)]; remember(one[0]); return { line: say('open' + pool, { h: one[1] }), story: one[0] }; }
    return { line: say(pool) };
  }
  function mount(root) {
    try { opening = JSON.parse(root.getAttribute('data-stories')) || []; } catch (e) { opening = []; }
    root.textContent = ''; told = served = asked = null;
    root.className = 'ari-bar';
    if (notes.off) {
      var back = el('button', 'ari-chip ari-call', '\u2615 Call Ari back'); back.type = 'button';
      back.addEventListener('click', function () { notes.off = false; keep(); mount(root); var i = root.querySelector('input'); if (i) i.focus(); });
      root.appendChild(back); root.classList.add('ari-away');
      return;
    }
    root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Ari\'s bar: ask for a page to read');
    var log = el('div', 'ari-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-label', 'Your chat with Ari');
    var menu = el('div', 'ari-orders'), ask = el('div', 'ari-ask'), input = el('input'), send = el('button', 'ari-send', 'Order'), home = el('button', 'ari-home', 'Send Ari home');
    input.type = 'text'; input.maxLength = 120; input.placeholder = 'or say it yourself: why is my job pending?'; input.autocomplete = 'off'; input.enterKeyHint = 'send'; input.setAttribute('aria-label', 'Tell Ari what you would like to read');
    send.type = home.type = 'button';

    function put(who, text, cups, more, note) {
      var turn = el('div', 'ari-turn ' + who);
      turn.appendChild(el('p', 'ari-says', text));
      if (note) turn.appendChild(el('p', 'ari-note', note));
      (cups || []).forEach(function (c) { turn.appendChild(cup(c)); });
      if (more && more.length) { var m = el('div', 'ari-more'); chips(m, more, order); turn.appendChild(m); }
      log.appendChild(turn);
      while (log.children.length > 6) log.removeChild(log.firstChild);  // the last three exchanges are enough
      return turn;
    }
    var words = '';
    function order(what, label, from) {
      if (asked === '@search' && YES.test(what)) { put('me', what); asked = null; what = '@search'; }
      if (what === '@search') {
        if (window.acotSearch) { window.acotSearch.open(); var s = document.querySelector('#sp-input'); if (s) { s.value = words; s.dispatchEvent(new Event('input', { bubbles: true })); } }
        return;
      }
      if (what.charAt(0) !== '@') words = what;
      var moved = false;   // the pressed button goes away: the reply takes the focus (not the text box, which would open a phone's keyboard)
      Array.prototype.forEach.call(log.querySelectorAll('.ari-more'), function (m) { if (m.contains(from)) moved = true; m.remove(); });
      put('me', label || what);
      fetchShelf().then(function () {
        tapped = !!from;
        if (opened) { var p = shelf.by[opened]; opened = null; if (p && p.story) told = { p: p }; }   // the greeting's story is the one on the counter
        var a = answer(what);
        if (a.search) asked = '@search';
        notes.gave = (notes.gave || []).concat(a.cups.map(function (c) { return route(c.p); })).slice(-40); keep();
        return put('ari', a.line, a.cups, a.chips, a.note);
      }).catch(function (e) { console.warn('ari-bar:', e.message); return put('ari', say('broken'), [], [['Search the shelves', '@search']]); })
        .then(function (turn) { if (!root.isConnected) return; if (moved) { turn.tabIndex = -1; turn.focus({ preventScroll: true }); } turn.scrollIntoView({ block: 'nearest' }); });
    }
    function typed() { var t = input.value.trim(); if (t) { input.value = ''; order(t); } }
    send.addEventListener('click', typed);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); typed(); } });
    home.addEventListener('click', function () { notes.off = true; keep(); mount(root); root.querySelector('button').focus(); });

    var g = greeting(), opened = g.story;
    asked = g.go ? 'where was I' : g.sip ? '@sip' : null;
    var first = put('ari', g.line + (canKeep() ? '' : ' ' + LINES.nokeep[0]));
    if (g.sip) { var m = el('div', 'ari-more'); chips(m, [['Go on, ask me', '@sip'], ['Another time', '@later']], order); first.appendChild(m); }
    if (g.story) { var s = el('div', 'ari-more'); chips(s, ASKED, order); first.appendChild(s); }
    if (g.go) { var warm = el('a', 'ari-chip ari-warm', 'Warm it up'); warm.href = '#' + g.go; first.appendChild(warm); root.classList.add('ari-resumes'); }
    notes.seen = Date.now(); keep();
    chips(menu, orders(), order);
    [input, send].forEach(function (e) { ask.appendChild(e); });
    [log, menu, ask, home].forEach(function (e) { root.appendChild(e); });
  }
  window.ariBar = { mount: mount, LINES: LINES, test: function () { return fetchShelf().then(function () { return function (t) { var o = hear(t); o.asked = false; lastOrder = o; var a = answer.run(o); told = served = asked = null; return { line: a.line, cups: a.cups.map(function (c) { return { path: c.p.path, min: c.p.min, draft: !!c.p.draft }; }) }; }; }); } };
})();
