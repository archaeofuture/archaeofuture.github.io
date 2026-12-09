/* 共通機能：外部ライブラリ不要。HTMLに文字列を直接挿入せずDOMを生成する。 */
(() => {
  'use strict';
    // サイト設定の読み込み
  const config = window.SITE_CONFIG;

  if (config) {

    // HTML要素の文字列を変更する共通関数
    const setText = (selector, value) => {
      document.querySelectorAll(selector).forEach(el => {
        el.textContent = value;
      });
    };

    // ヘッダー
    setText('.brand strong', config.name);
    setText('.brand-mark', config.logo);
    setText('.brand small',
      `${config.englishName} · ${config.subtitle}`
    );

    // フッター
    setText('.footer-name', config.name);
    setText('.footer-inner p', config.tagline);

    // 著作権表記
    document.querySelectorAll('.footer-inner small')
      .forEach(el => {
        el.textContent =
          `© ${new Date().getFullYear()} ${config.author}`;
      });

    // ブラウザのタブに表示されるタイトル
    document.title = document.title.replace(
      /\s*\|\s*[^|]+$/,
      ` | ${config.name}`
    );

    // トップページのサイト紹介
    setText('.about-strip h2',
      `${config.name}について`
    );

    // プロフィールの筆名
    setText('.profile-aside h2', config.author);
  }
  const articles = Array.isArray(window.SITE_ARTICLES) ? window.SITE_ARTICLES : [];
  const categories = window.SITE_CATEGORIES || [];
  const $ = (selector) => document.querySelector(selector);
  const prefix = document.body.dataset.articleId ? '../' : '';
  const make = (tag, className, content) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content !== undefined) el.textContent = content;
    return el;
  };
  const link = (text, href, className) => {
    const a = make('a', className, text); a.href = href; return a;
  };
  const queryLink = (page, key, value) => `${prefix}${page}?${new URLSearchParams({ [key]: value })}`;
  const articleURL = (a) => `${prefix}articles/${encodeURIComponent(a.id)}.html`;
  const newest = (a,b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
  const normalize = (value) => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ja').replace(/\s+/g,' ').trim();
  const searchText = (a) => normalize([a.title,a.subtitle,a.category,a.type,a.summary,...a.tags,a.searchText || ''].join(' '));
  function articleRow(a) {
    const row = make('article','article-row');
    const meta = make('div','row-meta');
    const date = make('time','row-date',a.date.replaceAll('-','.')); date.dateTime = a.date;
    meta.append(date,link(a.category,queryLink('category.html','category',a.category),'row-category'));
    const content = make('div','row-content');
    const type = make('div','article-meta',a.type);
    const h = make('h3'); h.append(link(a.title,articleURL(a)));
    const summary = make('p','',a.summary);
    const tags = make('div','tag-list');
    a.tags.forEach(t => tags.append(link(`#${t}`,queryLink('archive.html','tag',t),'tag')));
    content.append(type,h,summary,tags);
    const arrow = link('↗',articleURL(a),'row-arrow'); arrow.setAttribute('aria-label',`${a.title}を読む`);
    row.append(meta,content,arrow); return row;
  }
  function renderList(container,items) {
    container.replaceChildren();
    if (!items.length) { container.append(make('p','empty-state','該当する記事がありません。条件を変更してお試しください。')); return; }
    container.append(...items.map(articleRow));
  }
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
  document.querySelectorAll('[data-category-count]').forEach(el => {
    el.textContent = `${articles.filter(a => a.category === el.dataset.categoryCount).length} 記事`;
  });
  if ($('#latest')) renderList($('#latest'), [...articles].sort(newest).slice(0,4));
  /* 記事一覧：URLに検索条件を保存し、共有・ブラウザの戻る操作に対応。 */
  const listPage = $('[data-list-page]');
  if (listPage) {
    const categoryPage = listPage.dataset.listPage === 'category';
    const form = $('#filter-form');
    const q = $('#query'), cat = $('#category-filter'), tag = $('#tag-filter'), type = $('#type-filter'), sort = $('#sort-filter');
    function addOptions(select, values) {
      [...new Set(values)].forEach(value => { const option = make('option','',value); option.value = value; select.append(option); });
    }
    addOptions(cat, [...categories.map(c=>c.name), ...articles.map(a=>a.category)]);
    addOptions(tag, articles.flatMap(a=>a.tags).sort((a,b)=>a.localeCompare(b,'ja')));
    addOptions(type, articles.map(a=>a.type));
    function valid(select,value,fallback='') { return [...select.options].some(o=>o.value===value) ? value : fallback; }
    function readURL() {
      const params = new URLSearchParams(location.search);
      q.value = params.get('q') || '';
      cat.value = valid(cat,params.get('category'));
      tag.value = valid(tag,params.get('tag'));
      type.value = valid(type,params.get('type'));
      sort.value = valid(sort,params.get('sort'),'new');
    }
    function updateCategory() {
      if (!categoryPage) return;
      const item = categories.find(c=>c.name===cat.value);
      $('#category-title').textContent = cat.value || 'カテゴリー';
      $('#category-en').textContent = item?.en || 'FIELDS OF INQUIRY';
      $('#category-desc').textContent = item?.description || '関心のある研究領域を選んで記事を読む。';
      $('#category-crumb').textContent = cat.value ? ` / ${cat.value}` : '';
      document.title =
  `${cat.value || 'カテゴリー'} | ${config?.name || '尚友齋'}`;
      document.querySelectorAll('.topic-card').forEach(a=>{
        const active = a.querySelector('[data-category-count]')?.dataset.categoryCount === cat.value;
        if (active) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
      });
    }
    function apply() {
      const words = normalize(q.value).split(' ').filter(Boolean);
      const filtered = articles.filter(a => (!cat.value || a.category===cat.value) && (!tag.value || a.tags.includes(tag.value)) && (!type.value || a.type===type.value) && words.every(word=>searchText(a).includes(word)));
      filtered.sort(sort.value==='old' ? (a,b)=>-newest(a,b) : newest);
      $('#result-count').textContent = `${filtered.length} 件の記事（全 ${articles.length} 件）`;
      renderList($('#results'),filtered); updateCategory();
    }
    function writeURL(mode='replace') {
      const params = new URLSearchParams();
      if (q.value.trim()) params.set('q',q.value.trim());
      if (cat.value) params.set('category',cat.value);
      if (tag.value) params.set('tag',tag.value);
      if (type.value) params.set('type',type.value);
      if (sort.value !== 'new') params.set('sort',sort.value);
      const url = location.pathname + (params.size ? `?${params}` : '') + location.hash;
      // file:// での表示も可能な範囲で維持する。
      try { if (url !== location.pathname+location.search+location.hash) history[mode+'State'](null,'',url); } catch { /* ローカルファイル環境ではURL更新が制限される場合がある */ }
    }
    readURL(); apply();
    form.addEventListener('submit',e=>{e.preventDefault(); writeURL('push'); apply();});
    q.addEventListener('input',()=>{writeURL(); apply();});
    [cat,tag,type,sort].forEach(el=>el.addEventListener('change',()=>{writeURL('push'); apply();}));
    $('#reset-filters').addEventListener('click',()=>{q.value=''; cat.value=''; tag.value=''; type.value=''; sort.value='new'; writeURL('push'); apply();});
    window.addEventListener('popstate',()=>{readURL(); apply();});
  }
  /* 記事詳細：見出しのIDを使って目次を生成。既存のIDは変更しない。 */
  const body = $('#article-content');
  if (body && $('#toc')) {
    const toc = make('ol');
    body.querySelectorAll('h2,h3').forEach((heading,index)=>{
      if (!heading.id) {
        let id = `heading-${index+1}`; while (document.getElementById(id)) id += '-x'; heading.id = id;
      }
      const li = make('li',heading.tagName==='H3'?'subheading':'');
      li.append(link(heading.textContent,`#${encodeURIComponent(heading.id)}`)); toc.append(li);
    });
    $('#toc').append(toc);
  }
  /* 関連記事：同カテゴリーを3点、共通タグ1つにつき1点で評価する。 */
  const current = articles.find(a=>a.id===document.body.dataset.articleId);
  if (current && $('#related')) {
    const ranked = articles.filter(a=>a.id!==current.id).map(a=>({a, score:(a.category===current.category?3:0)+a.tags.filter(t=>current.tags.includes(t)).length}));
    ranked.sort((x,y)=>y.score-x.score || newest(x.a,y.a));
    renderList($('#related'),ranked.filter(x=>x.score>0).slice(0,3).map(x=>x.a));
  }
})();
