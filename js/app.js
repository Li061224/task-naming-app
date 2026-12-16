/* 任务管理与AI起名助手 —— 前端逻辑 */
(function () {
  'use strict';

  var STORAGE_KEY = 'task-naming-app.tasks.v1';

  /* ---------------- 顶部切换 ---------------- */
  var tabs = document.querySelectorAll('.tab');
  var views = { task: document.getElementById('view-task'), name: document.getElementById('view-name') };

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.dataset.view;
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      Object.keys(views).forEach(function (k) {
        views[k].classList.toggle('active', k === target);
      });
    });
  });

  /* ---------------- 任务管理 ---------------- */
  var taskInput = document.getElementById('taskInput');
  var addBtn = document.getElementById('addBtn');
  var taskList = document.getElementById('taskList');
  var taskEmpty = document.getElementById('taskEmpty');
  var taskStat = document.getElementById('taskStat');
  var taskHint = document.getElementById('taskHint');
  var clearDoneBtn = document.getElementById('clearDoneBtn');

  var tasks = loadTasks();

  function loadTasks() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      /* 隐私模式下写入失败时忽略，页面内仍可继续使用 */
    }
  }

  function renderTasks() {
    taskList.innerHTML = '';
    tasks.forEach(function (task) {
      var li = document.createElement('li');
      li.className = 'task-item' + (task.done ? ' done' : '');

      var box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !!task.done;
      box.addEventListener('change', function () {
        task.done = box.checked;
        saveTasks();
        renderTasks();
      });

      var text = document.createElement('span');
      text.className = 'task-text';
      text.textContent = task.title;

      var del = document.createElement('button');
      del.className = 'del';
      del.type = 'button';
      del.title = '删除';
      del.textContent = '×';
      del.addEventListener('click', function () {
        tasks = tasks.filter(function (t) { return t.id !== task.id; });
        saveTasks();
        renderTasks();
      });

      li.appendChild(box);
      li.appendChild(text);
      li.appendChild(del);
      taskList.appendChild(li);
    });

    var doneCount = tasks.filter(function (t) { return t.done; }).length;
    taskStat.textContent = '共 ' + tasks.length + ' 项，已完成 ' + doneCount + ' 项';
    taskEmpty.hidden = tasks.length > 0;
  }

  function addTask() {
    var value = taskInput.value.trim();
    if (!value) {
      taskHint.hidden = false;
      taskInput.focus();
      return;
    }
    taskHint.hidden = true;
    tasks.push({ id: Date.now() + '-' + Math.random().toString(16).slice(2, 6), title: value, done: false });
    taskInput.value = '';
    saveTasks();
    renderTasks();
  }

  addBtn.addEventListener('click', addTask);
  taskInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') addTask();
  });
  taskInput.addEventListener('input', function () {
    if (taskInput.value.trim()) taskHint.hidden = true;
  });

  clearDoneBtn.addEventListener('click', function () {
    tasks = tasks.filter(function (t) { return !t.done; });
    saveTasks();
    renderTasks();
  });

  renderTasks();

  /* ---------------- 起名 ---------------- */
  var keywordInput = document.getElementById('keywordInput');
  var styleGroup = document.getElementById('styleGroup');
  var genBtn = document.getElementById('genBtn');
  var nameHint = document.getElementById('nameHint');
  var nameStatus = document.getElementById('nameStatus');
  var nameResults = document.getElementById('nameResults');

  var currentStyle = '简洁';

  styleGroup.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    currentStyle = chip.dataset.style;
    Array.prototype.forEach.call(styleGroup.children, function (c) {
      c.classList.toggle('active', c === chip);
    });
  });

  var STYLE_WORDS = {
    '简洁': ['轻序', '简记', '速办', '一行', '清单', '日清', '小办', '有序', '轻单', '即办'],
    '文艺': ['拾光', '初见', '纸间', '微澜', '晚风', '墨舍', '雁字', '青简', '缓行', '小站'],
    '活泼': ['打勾啦', '搞定鸭', '元气单', '冲冲', '小目标', '加把劲', '速速', '蹦蹦', '来一单', '加油']
  };

  var STYLE_SUFFIX = {
    '简洁': ['清单', '助手', '面板'],
    '文艺': ['小站', '记', '集'],
    '活泼': ['小队', '加油站', '小助手']
  };

  function localNames(keyword, style) {
    var base = (keyword || '我的').slice(0, 8);
    var words = STYLE_WORDS[style] || STYLE_WORDS['简洁'];
    var suffix = STYLE_SUFFIX[style] || STYLE_SUFFIX['简洁'];
    var out = [];
    out.push(base + suffix[0]);
    out.push(base + suffix[1]);
    for (var i = 0; i < 8; i++) {
      out.push(words[i % words.length] + (i % 2 === 0 ? base : suffix[i % suffix.length]));
    }
    return unique(out).slice(0, 10);
  }

  function unique(list) {
    var seen = {};
    return list.filter(function (x) {
      if (!x || seen[x]) return false;
      seen[x] = 1;
      return true;
    });
  }

  function fetchNames(keyword, style) {
    /* 本地直接打开（file://）时没有接口，直接用本地候选词 */
    if (location.protocol === 'file:') {
      return Promise.resolve({ names: localNames(keyword, style), source: 'local' });
    }
    return fetch('/api/name', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword: keyword, style: style })
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.names) || !data.names.length) throw new Error('empty');
        return data;
      })
      .catch(function () {
        return { names: localNames(keyword, style), source: 'local' };
      });
  }

  function renderNames(names) {
    nameResults.innerHTML = '';
    names.forEach(function (name) {
      var card = document.createElement('div');
      card.className = 'name-card';

      var span = document.createElement('span');
      span.className = 'name';
      span.textContent = name;

      var btn = document.createElement('button');
      btn.className = 'copy';
      btn.type = 'button';
      btn.textContent = '复制';
      btn.addEventListener('click', function () {
        copyText(name, btn);
      });

      card.appendChild(span);
      card.appendChild(btn);
      nameResults.appendChild(card);
    });
  }

  function copyText(text, btn) {
    function done() {
      btn.textContent = '已复制';
      btn.classList.add('ok');
      setTimeout(function () {
        btn.textContent = '复制';
        btn.classList.remove('ok');
      }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* 忽略 */ }
      document.body.removeChild(ta);
    }
  }

  genBtn.addEventListener('click', function () {
    var keyword = keywordInput.value.trim();
    if (!keyword) {
      nameHint.hidden = false;
      keywordInput.focus();
      return;
    }
    nameHint.hidden = true;
    genBtn.disabled = true;
    nameStatus.hidden = false;
    nameStatus.textContent = '生成中，请稍候…';
    nameResults.innerHTML = '';

    fetchNames(keyword, currentStyle).then(function (data) {
      renderNames(data.names);
      nameStatus.textContent = data.source === 'ai' ? '由AI生成，共 ' + data.names.length + ' 个名称' : '共 ' + data.names.length + ' 个名称，点击右侧可复制';
    }).finally(function () {
      genBtn.disabled = false;
    });
  });

  keywordInput.addEventListener('input', function () {
    if (keywordInput.value.trim()) nameHint.hidden = true;
  });
})();
