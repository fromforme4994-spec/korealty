/* KOREALTY DMC — interactions */

(function () {
  "use strict";

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Mobile navigation ---------- */
  const burger = $(".burger");
  const nav = $(".nav");
  if (burger && nav) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      // 화면낭독기는 이 이름을 읽는다. 열린 뒤에도 "열기"면 거꾸로 안내하게 된다.
      burger.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    };

    burger.addEventListener("click", () => {
      setOpen(!nav.classList.contains("is-open"));
    });

    /* 메뉴를 연 채로 스크롤하면 접는다. 열어둔 메뉴가 본문을 가린 채
       따라다니면 어디를 보고 있는지 알 수 없다.
       메뉴 항목을 눌러 페이지가 이동할 때의 스크롤과는 무관하다(페이지가 바뀐다). */
    let last = window.scrollY;
    window.addEventListener("scroll", () => {
      if (!nav.classList.contains("is-open")) {
        last = window.scrollY;
        return;
      }
      // 손가락이 살짝 닿아 생기는 미세한 흔들림으로는 닫지 않는다.
      if (Math.abs(window.scrollY - last) > 8) setOpen(false);
    }, { passive: true });
  }

  /* ---------- 메뉴의 움직이는 알약 ----------
     흰 알약 하나가 마우스를 따라 옮겨 다니고, 손을 떼면 현재 페이지 자리로
     돌아간다. 항목마다 배경을 켜면 현재 위치 표시와 호버 표시가 동시에 떠서
     지금 어디에 있는지가 흐려진다.

     좁은 화면(900px 이하)의 메뉴는 세로 목록이라 알약을 쓰지 않는다. 그때는
     CSS 의 원래 표시(옅은 바탕 + 빨간 세로선)가 그대로 산다. */
  (function () {
    const nav = $(".nav");
    if (!nav) return;

    const 넓은화면 = window.matchMedia("(min-width: 901px)");
    const links = $$("a", nav);
    const pill = document.createElement("span");
    pill.className = "nav__pill";
    pill.setAttribute("aria-hidden", "true");
    nav.insertBefore(pill, nav.firstChild);

    const 현재 = () => $('a[aria-current="page"]', nav);

    function 옮기기(el) {
      if (!넓은화면.matches || !el) { pill.style.opacity = "0"; return; }
      // offsetLeft/Top 은 .nav 기준이다(.nav 가 position:relative).
      pill.style.width = el.offsetWidth + "px";
      pill.style.height = el.offsetHeight + "px";
      pill.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
      pill.style.opacity = "1";
    }

    const 돌아가기 = () => 옮기기(현재());

    links.forEach((a) => {
      a.addEventListener("mouseenter", () => 옮기기(a));
      a.addEventListener("focus", () => 옮기기(a));   // 키보드로 옮겨 다닐 때도 따라온다
    });
    nav.addEventListener("mouseleave", 돌아가기);
    nav.addEventListener("focusout", (e) => {
      if (!nav.contains(e.relatedTarget)) 돌아가기();
    });

    /* 폰트가 늦게 오면 글자 폭이 바뀌어 알약이 어긋난다. 다 온 뒤 한 번 더 맞춘다. */
    돌아가기();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(돌아가기);
    window.addEventListener("resize", 돌아가기);
    넓은화면.addEventListener("change", 돌아가기);
  })();

  /* ---------- Scroll reveal ---------- */
  const rise = $$(".rise");
  if (rise.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    rise.forEach((el) => io.observe(el));
  }

  /* ---------- Count-up: 숫자가 화면에 들어오면 0에서 올라간다 ---------- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const counters = $$("[data-count-up]");
  if (counters.length && "IntersectionObserver" in window) {
    const run = (el) => {
      const final = el.textContent;                 // 원본(콤마 등)을 그대로 되돌리려고 보관
      const target = parseInt(final.replace(/[^\d]/g, ""), 10);
      if (!Number.isFinite(target)) return;
      if (reduceMotion) return;                      // 모션 최소화 설정이면 최종값 그대로 둔다
      const dur = 1200;
      const t0 = performance.now();
      el.textContent = "0";
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);        // easeOutCubic
        if (p < 1) {
          el.textContent = String(Math.round(target * eased));
          requestAnimationFrame(tick);
        } else {
          el.textContent = final;                    // 콤마 등 원본 서식으로 마무리
        }
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { run(e.target); obs.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => io.observe(el));
  }

  /* ---------- Scope explorer: pins + tabs + card ---------- */
  const scope = $("[data-scope]");
  if (scope && typeof SCOPES !== "undefined") {
    const card  = $("[data-scope-card]", scope);
    const tabs  = $("[data-scope-tabs]", scope);
    const image = $(".scope", scope);

    SCOPES.forEach((s, i) => {
      const pin = document.createElement("button");
      pin.className = "pin";
      pin.type = "button";
      pin.textContent = "+";
      pin.style.left = s.pin.x + "%";
      pin.style.top  = s.pin.y + "%";
      pin.setAttribute("aria-expanded", String(i === 0));
      pin.setAttribute("aria-label", s.title + " 자세히 보기");
      pin.addEventListener("click", () => select(i));
      image.appendChild(pin);

      const tab = document.createElement("button");
      tab.type = "button";
      tab.textContent = s.tab;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(i === 0));
      tab.addEventListener("click", () => select(i));
      tabs.appendChild(tab);
    });

    function select(i) {
      const s = SCOPES[i];
      $$(".pin", image).forEach((p, k) => p.setAttribute("aria-expanded", String(k === i)));
      $$("button", tabs).forEach((t, k) => t.setAttribute("aria-selected", String(k === i)));

      card.innerHTML = `
        <h3 class="h-card">${s.title}</h3>
        <p>${s.desc}</p>
        <ol class="scope__flow">
          ${s.flow.map((f, k) => `<li><b>${String(k + 1).padStart(2, "0")}</b><span>${f}</span></li>`).join("")}
        </ol>
        <div class="scope__cost">
          <span>${s.metricLabel}</span>
          <b>${s.metric}</b>
        </div>`;
    }

    select(0);
  }

  /* ---------- Process timeline: 단계를 누르면 설명이 바뀐다 ---------- */
  const proc = $("[data-proc]");
  if (proc && typeof PROCESS !== "undefined") {
    const stepsEl = $(".proc__steps", proc);
    const panel = $("[data-proc-panel]", proc);

    function selectStep(i) {
      $$(".proc__step", stepsEl).forEach((b, j) =>
        b.setAttribute("aria-selected", String(j === i))
      );
      const p = PROCESS[i];
      panel.innerHTML =
        `<span class="proc__no num">STEP ${p.step}</span>` +
        `<h3 class="h-card">${p.title}</h3>` +
        `<p>${p.desc}</p>`;
    }

    PROCESS.forEach((p, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "proc__step";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(i === 0));
      b.innerHTML =
        `<span class="proc__dot num">${p.step}</span>` +
        `<span class="proc__label">${p.title}</span>`;
      b.addEventListener("click", () => selectStep(i));
      b.addEventListener("mouseenter", () => selectStep(i));
      stepsEl.appendChild(b);
    });

    selectStep(0);
  }

  /* ---------- Site map ----------
     현장을 실제 위치에 찍는다. 실적에서 가장 먼저 궁금한 것은 "어디"이기 때문이다. */
  const map = $("[data-map]");
  if (map && typeof PROJECTS !== "undefined" && typeof SEOUL_GU !== "undefined") {
    /* 라벨은 지도 상자 안에 앉는다. 상자가 가운데로 좁아져도 함께 따라오도록
       DOM에서도 .map 안으로 넣는다. */
    const card = $("[data-map-card]");
    map.appendChild(card);

    /* 핀은 지도와 같은 상자 안에서 %로 찍힌다. SVG만 가운데 옮기면 핀이 어긋나므로
       둘을 같은 래퍼(.map__plot)에 넣는다. */
    const plot = document.createElement("div");
    plot.className = "map__plot";
    map.appendChild(plot);

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 1000 620");
    svg.setAttribute("class", "map__svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "서울 프로젝트 위치 지도");

    SEOUL_GU.forEach((gu) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", gu.d);
      path.setAttribute("class", "map__gu");
      path.innerHTML = `<title>${gu.name}</title>`;
      svg.appendChild(path);
    });
    plot.appendChild(svg);

    /* 서울 외 지역 목록도 지도 상자 안으로 옮긴다. 밖에 두면 바로 아래 필터 버튼과
       생김새가 같아 누를 수 있는 것처럼 보인다. plot 뒤에 붙어 지도 아래에 앉는다. */
    const away = map.parentElement.querySelector(".map__away");
    if (away) map.appendChild(away);

    const inSeoul = PROJECTS.filter((p) => SITE_XY[p.no]);

    function show(p) {
      $$(".map__pin", plot).forEach((b) =>
        b.setAttribute("aria-expanded", String(Number(b.dataset.no) === p.no))
      );
      card.innerHTML = `<span>현장명 :</span><b>${p.name}</b>`;
      card.hidden = false;
    }

    inSeoul.forEach((p) => {
      const xy = SITE_XY[p.no];
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "map__pin";
      pin.dataset.no = p.no;
      pin.dataset.cat = p.cat;
      pin.style.left = (xy.x / 1000 * 100) + "%";
      pin.style.top = (xy.y / 620 * 100) + "%";
      pin.setAttribute("aria-expanded", "false");
      pin.setAttribute("aria-label", `${p.name} — ${p.loc}`);
      pin.innerHTML = `<i></i><span class="map__label">${p.name}</span>`;
      pin.addEventListener("click", () => show(p));
      plot.appendChild(pin);
    });

    /* 마곡 퀸즈파크9·10처럼 실제로 몇 미터 거리인 현장들은 동그라미가 겹쳐
       아래 핀을 아예 누를 수 없다. 겹치는 것끼리만 최소 간격까지 밀어낸다.
       지도 크기가 바뀌면 겹침 정도도 달라지므로 픽셀 기준으로 다시 계산한다. */
    const MIN_GAP = 19; // 동그라미 14px + 여유

    function declutter() {
      const W = plot.clientWidth, H = plot.clientHeight;
      if (!W) return;
      const items = $$(".map__pin", plot).map((pin) => ({
        pin,
        bx: parseFloat(pin.style.left) / 100 * W,
        by: parseFloat(pin.style.top) / 100 * H,
      }));
      items.forEach((it) => { it.x = it.bx; it.y = it.by; });

      for (let pass = 0; pass < 80; pass++) {
        let moved = false;
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const a = items[i], b = items[j];
            let dx = b.x - a.x, dy = b.y - a.y;
            let d = Math.hypot(dx, dy);
            if (d >= MIN_GAP) continue;
            if (d < 0.01) { dx = Math.cos(i); dy = Math.sin(i); d = 1; }
            const push = (MIN_GAP - d) / 2;
            const ux = dx / d, uy = dy / d;
            a.x -= ux * push; a.y -= uy * push;
            b.x += ux * push; b.y += uy * push;
            moved = true;
          }
        }
        if (!moved) break;
      }

      items.forEach((it) => {
        it.pin.style.transform =
          `translate(${-7 + (it.x - it.bx)}px, ${-7 + (it.y - it.by)}px)`;
      });
    }

    declutter();
    if (window.ResizeObserver) new ResizeObserver(declutter).observe(plot);

    /* 넓은 지도에 점 20개만 찍히면 빈 면적이 먼저 눈에 들어와 실적이 적어 보인다.
       현장이 있는 자치구를 건수만큼 진하게 칠해, 빈 면을 '커버한 지역'으로 바꾼다.
       구 판정은 핀의 원래 좌표(겹침 보정 전)를 SVG 도형에 넣어 브라우저가 직접 한다. */
    function shadeDistricts() {
      const pt = svg.createSVGPoint();
      const paths = $$(".map__gu", svg);
      const count = {};

      $$(".map__pin", plot).forEach((pin) => {
        if (pin.hidden) return;
        pt.x = parseFloat(pin.style.left) / 100 * 1000;
        pt.y = parseFloat(pin.style.top) / 100 * 620;
        for (const path of paths) {
          if (path.isPointInFill(pt)) {
            const gu = path.querySelector("title").textContent;
            count[gu] = (count[gu] || 0) + 1;
            break;
          }
        }
      });

      paths.forEach((path) => {
        const n = count[path.querySelector("title").textContent] || 0;
        path.classList.remove("is-lv1", "is-lv2", "is-lv3");
        if (n >= 4) path.classList.add("is-lv3");
        else if (n >= 2) path.classList.add("is-lv2");
        else if (n === 1) path.classList.add("is-lv1");
      });

      return Object.keys(count).length;
    }

    /* 구 개수는 핀 좌표가 어느 구 도형 안에 있는지(isPointInFill)로 센다.
       그런데 그 판정은 화면에 그려져 있을 때만 답을 준다 — 좁은 화면에서
       지도를 display:none 으로 감추면 전부 '바깥'이 되어 0개 구가 된다.
       재는 동안만 잠깐 되살린다. 그 사이 화면은 그려지지 않으므로(한 번의
       동기 실행) 사용자에게는 보이지 않는다. display:none 을 유지해야
       숨은 지도의 핀들이 키보드 탭 순서에 끼어들지 않는다. */
    const mapWrap = $("[data-map-wrap]");
    const 숨어있음 = mapWrap && getComputedStyle(mapWrap).display === "none";
    if (숨어있음) mapWrap.style.display = "block";
    const covered = shadeDistricts();
    if (숨어있음) mapWrap.style.removeProperty("display");

    const guCount = $("[data-gu-count]");
    if (guCount) guCount.textContent = covered;

    /* 처음 열었을 때 마곡 퀸즈파크10(NO.18)을 띄운다. 필터로 빠져 있으면 첫 현장. */
    show(inSeoul.find((p) => p.no === 18) || inSeoul[0]);

    /* 필터가 지도와 목록을 동시에 좁힌다.
       유형에 따라 서울에 현장이 하나도 없을 수 있다(조합 2건은 일산·김포).
       그때 지도만 비면 고장으로 보이므로 이유를 적는다. */
    const empty = document.createElement("p");
    empty.className = "map__empty";
    empty.hidden = true;
    map.appendChild(empty);

    map.filterTo = (cat) => {
      let shown = 0;
      $$(".map__pin", plot).forEach((b) => {
        const hit = cat === "전체" || b.dataset.cat === cat;
        b.hidden = !hit;
        if (hit) shown++;
      });

      // 걸러낸 뒤의 현장만으로 다시 칠한다. 안 그러면 핀은 사라졌는데 색만 남는다.
      shadeDistricts();

      if (shown === 0) {
        empty.textContent = `${cat} 현장은 서울 밖에 있습니다. 아래 목록에서 확인하세요.`;
        empty.hidden = false;
        card.hidden = true;
      } else {
        empty.hidden = true;
        card.hidden = false;
        const active = $(".map__pin[aria-expanded='true']", plot);
        if (!active || active.hidden) {
          const first = $$(".map__pin", plot).find((b) => !b.hidden);
          if (first) first.click();
        }
      }
    };
  }

  /* ---------- Portfolio: filter + render ---------- */
  const board = $("[data-projects]");
  if (board && typeof PROJECTS !== "undefined") {
    const rail = $("[data-filters]");
    const count = $("[data-count]");
    const cats = ["전체", "오피스텔", "주거시설", "상업시설", "조합", "오피스"];

    /* 한 장의 마크업으로 두 모양을 만든다. 넓은 화면(701px~)에서는 사진 카드 —
       평소엔 사진과 이름, 마우스를 올리면 .proj__info 가 아래에서 올라온다.
       좁은 화면에서는 사진 쪽을 감추고 .proj__info 를 그대로 정보 카드로 쓴다.
       같은 자료를 두 번 적지 않으려고 정보는 .proj__info 하나뿐이고,
       사진 쪽 요소(img·뱃지·번호·캡션)는 보조라 aria-hidden 이다.
       tools/build-portfolio.py 의 card() 와 같아야 한다. */
    function card(p) {
      const no = String(p.no).padStart(2, "0");
      return `
        <article class="proj rise is-in" data-cat="${p.cat}" data-no="${p.no}" tabindex="0" role="button" aria-haspopup="dialog">
          <div class="proj__info">
            <span class="proj__no num">NO. ${no}</span>
            <span class="proj__type">${p.type}</span>
            <h3>${p.name}</h3>
            <dl>
              <dt>발주처</dt><dd>${p.client}</dd>
              <dt>위치</dt><dd>${p.loc}</dd>
              <dt>규모</dt><dd>${p.scale}${p.up !== null ? ` · 지하 ${p.down}층 / 지상 ${p.up}층` : ""}</dd>
              <dt>시공사</dt><dd>${p.builder}</dd>
              <dt>사업기간</dt><dd>${p.period}</dd>
            </dl>
            <span class="proj__more" aria-hidden="true">사진 크게 보기<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
          </div>
          <div class="proj__view" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </div>
          <img class="proj__img" src="${p.img}" alt="" width="854" height="485" loading="lazy" decoding="async" aria-hidden="true">
          <span class="proj__badge" aria-hidden="true">${p.status}</span>
          <span class="proj__idx num" aria-hidden="true">NO. ${no}</span>
          <div class="proj__cap" aria-hidden="true"><small>${p.type}</small><b>${p.name}</b></div>
        </article>`;
    }

    function render(cat) {
      const list = cat === "전체" ? PROJECTS : PROJECTS.filter((p) => p.cat === cat);
      board.innerHTML = list.map(card).join("");
      if (count) count.textContent = list.length;
    }

    /* ---------- Portfolio: click a card to see the photo + 분양 상태 ---------- */
    const modal = document.createElement("div");
    modal.className = "proj-modal";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="proj-modal__backdrop" data-proj-close></div>
      <div class="proj-modal__box" role="dialog" aria-modal="true" aria-labelledby="proj-modal-name">
        <button type="button" class="proj-modal__x" data-proj-close aria-label="닫기">&times;</button>
        <div class="proj-modal__media">
          <img data-proj-img alt="">
          <span class="proj-modal__status" data-proj-status></span>
        </div>
        <div class="proj-modal__body">
          <span class="proj-modal__no num" data-proj-no></span>
          <h3 id="proj-modal-name" data-proj-name></h3>
          <p class="proj-modal__type" data-proj-type></p>
        </div>
      </div>`;
    document.body.appendChild(modal);

    const modalImg    = $("[data-proj-img]", modal);
    const modalStatus = $("[data-proj-status]", modal);
    const modalNo     = $("[data-proj-no]", modal);
    const modalName   = $("[data-proj-name]", modal);
    const modalType   = $("[data-proj-type]", modal);
    let lastFocus = null;

    /* 사진을 못 받아오면 빈 액자만 남아 고장으로 보인다. 그때는 사진 칸을
       접고 글 정보만 보여준다. data.js가 옛 캐시라 img가 없을 때도 같다. */
    const modalMedia = $(".proj-modal__media", modal);
    modalImg.addEventListener("error", () => { modalMedia.hidden = true; });

    /* 모달의 <img> 는 하나를 계속 쓴다. src 만 바꾸면 브라우저(크롬)는 새 사진이
       다 받아질 때까지 이전 현장 사진을 그대로 그려 둔다 — 그래서 현장을 누를
       때마다 직전 현장 사진이 먼저 보이다가 바뀌었다. 열 때마다 사진을 감추고
       (is-loading), 새 사진이 load 된 뒤에야 보여 준다. */
    modalImg.addEventListener("load", () => modalMedia.classList.remove("is-loading"));

    function openModal(p) {
      if (!p) return;
      modalMedia.hidden = !p.img;
      if (p.img) {
        modalMedia.classList.add("is-loading");
        modalImg.removeAttribute("src");
        modalImg.alt = `${p.name} 현장 사진`;
        modalImg.src = p.img;
        // 이미 받아 둔 사진이면 load 가 바로(또는 이미) 끝나 있다.
        if (modalImg.complete && modalImg.naturalWidth > 0) modalMedia.classList.remove("is-loading");
      }
      modalStatus.textContent = p.status || "";
      modalStatus.dataset.status = p.status || "";
      modalNo.textContent = `NO. ${String(p.no).padStart(2, "0")}`;
      modalName.textContent = p.name;
      modalType.textContent = p.type;
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      $(".proj-modal__x", modal).focus();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove("no-scroll");
      if (lastFocus) lastFocus.focus();
    }

    /* 마우스 올림이 없는 넓은 화면(태블릿)에서는 올림 대신 누름으로 정보를 연다.
       첫 누름은 정보 패널을 열고, 열려 있는 카드를 다시 누르면 사진 창이 열린다. */
    const tapToReveal = window.matchMedia("(min-width: 701px) and (hover: none)");
    const closeOpenCards = (except) =>
      $$(".proj.is-open", board).forEach((x) => { if (x !== except) x.classList.remove("is-open"); });

    board.addEventListener("click", (e) => {
      const art = e.target.closest("[data-no]");
      if (!art) return;
      if (tapToReveal.matches && !art.classList.contains("is-open")) {
        closeOpenCards(art);
        art.classList.add("is-open");
        return;
      }
      const p = PROJECTS.find((x) => x.no === Number(art.dataset.no));
      openModal(p);
    });
    document.addEventListener("click", (e) => {
      if (tapToReveal.matches && !e.target.closest(".proj")) closeOpenCards(null);
    });

    board.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const art = e.target.closest("[data-no]");
      if (!art) return;
      e.preventDefault();
      const p = PROJECTS.find((x) => x.no === Number(art.dataset.no));
      openModal(p);
    });

    /* 누르기 전에 미리 받아 둔다. 마우스를 올리거나 초점이 오는 순간부터 사진을
       받기 시작하면, 누를 즈음에는 대부분 도착해 있어 사진이 바로 뜬다.
       (터치 화면은 누르는 순간이 곧 시작이라 이 효과가 없다.) */
    const warmed = new Set();
    function warm(e) {
      const el = e.target.closest && e.target.closest("[data-no], [data-proj-open]");
      if (!el) return;
      const no = Number(el.dataset.no || el.dataset.projOpen);
      if (warmed.has(no)) return;
      const p = PROJECTS.find((x) => x.no === no);
      if (!p || !p.img) return;
      warmed.add(no);
      new Image().src = p.img;
    }
    document.addEventListener("pointerover", warm);
    document.addEventListener("focusin", warm);

    /* 실적 목록 밖(대표 현장 커버플로우)에서도 같은 사진 모달을 연다.
       목록은 필터를 걸면 다시 그려지므로, 그 바깥 요소는 여기서 따로 받는다. */
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-proj-open]");
      if (!el) return;
      const p = PROJECTS.find((x) => x.no === Number(el.dataset.projOpen));
      if (p) openModal(p);
    });

    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-proj-close]")) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });

    cats.forEach((c, i) => {
      const n = c === "전체" ? PROJECTS.length : PROJECTS.filter((p) => p.cat === c).length;
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = `${c}<span class="num">${n}</span>`;
      b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", () => {
        $$("button", rail).forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
        render(c);
        const m = $("[data-map]");
        if (m && m.filterTo) m.filterTo(c);
      });
      rail.appendChild(b);
    });

    render("전체");
  }

  /* ---------- Inquiry form: Formspree로 접수 (페이지 이동 없이) ----------
     web3forms를 쓰다가 옮겼다. web3forms는 API가 success를 응답하고
     사용량도 정상 카운트되는데도 실제 메일이 어디에도(네이버·지메일
     받은편지함·프로모션·스팸 전부) 안 와서, 서비스 쪽 발송 파이프라인이
     막힌 것으로 보고 교체했다. */
  const form = $("[data-inquiry]");
  if (form) {
    const msg = $("[data-msg]", form);
    const btn = $("[data-submit]", form);
    const replyTo = $('[name="_replyto"]', form);
    const email = $('[name="이메일"]', form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (replyTo && email) replyTo.value = email.value;

      const label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "보내는 중…";
      msg.textContent = "";
      msg.className = "form__msg";

      try {
        /* FormData를 그대로 보낸다. Content-Type을 직접 지정하면 CORS
           preflight(OPTIONS)를 먼저 보내야 하는데, web3forms에서 이
           단계가 막혀 있었다(그 여파로 서비스를 교체했다). FormData는
           브라우저가 Content-Type을 자동으로 multipart/form-data로
           붙여 preflight 없이 바로 나가는 "단순 요청"이 된다. */
        const res = await fetch(form.action, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        if (res.ok) {
          form.reset();
          msg.textContent = "상담 신청이 접수되었습니다. 담당자가 곧 연락드리겠습니다.";
          msg.classList.add("is-ok");
        } else {
          msg.textContent = "전송에 실패했습니다. 잠시 후 다시 시도하시거나 1599-5022로 전화 주세요.";
          msg.classList.add("is-err");
        }
      } catch (err) {
        msg.textContent = "네트워크 오류로 전송하지 못했습니다. 1599-5022로 전화 주세요.";
        msg.classList.add("is-err");
      } finally {
        btn.disabled = false;
        btn.textContent = label;
      }
    });
  }

  /* ---------- 맨 위로 ----------
     페이지가 길어(실적은 5,700px) 아래에서 위로 돌아갈 방법이 없었다.
     여섯 페이지에 같은 마크업을 붙이지 않고 여기서 한 번 만들어 붙인다.
     스크롤은 rAF 로 한 번만 읽는다 — 스크롤 이벤트마다 위치를 물으면
     그때마다 배치 계산이 일어나 손가락이 무거워진다. */
  (function () {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "to-top";
    btn.setAttribute("aria-label", "맨 위로");
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(btn);

    const 부드럽게 = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: 부드럽게 ? "smooth" : "auto" });
    });

    let 대기 = false;
    const 보이기 = () => {
      대기 = false;
      btn.classList.toggle("is-on", window.scrollY > 600);
    };
    window.addEventListener("scroll", () => {
      if (대기) return;
      대기 = true;
      requestAnimationFrame(보이기);
    }, { passive: true });
    보이기();
  })();
})();
