
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const MAX_BODY = 9 * 1024 * 1024;

function uid(prefix = "id") {
  return prefix + "_" + crypto.randomBytes(9).toString("hex");
}

function now() {
  return new Date().toISOString();
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(String(password), salt, 120000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const test = crypto.pbkdf2Sync(String(password), salt, 120000, 32, "sha256").toString("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(test, "hex"));
  } catch {
    return false;
  }
}

function defaultDb() {
  return {
    users: [
      {
        id: "user_admin",
        name: "Редактор",
        group: "Администрация",
        login: "admin",
        passwordHash: hashPassword("mir2026"),
        role: "editor",
        blocked: false,
        createdAt: now()
      }
    ],
    sessions: [],
    posts: [
      {
        id: uid("post"),
        title: "Прогулка по лесной тропе",
        date: "12 апреля 2026",
        place: "Сосновый бор",
        children: "6Б класс, 16 человек",
        level: "Лёгкий маршрут",
        emoji: "🌲",
        photo: "",
        description: "Ребята прошли учебный маршрут, познакомились с правилами поведения в лесу и научились отмечать важные точки пути.",
        comments: [],
        createdAt: now(),
        updatedAt: now()
      },
      {
        id: uid("post"),
        title: "День туристических навыков",
        date: "4 мая 2026",
        place: "Школьный двор и парк",
        children: "5–8 классы, 28 человек",
        level: "Средний маршрут",
        emoji: "🏕️",
        photo: "",
        description: "Участники клуба учились собирать рюкзак, ставить палатку и работать в команде.",
        comments: [],
        createdAt: now(),
        updatedAt: now()
      }
    ],
    ideas: [],
    hikes: [
      {
        id: uid("hike"),
        title: "Прогулка в городской лесопарк",
        date: "18 мая 2026",
        place: "Лесопарк",
        status: "open",
        take: "вода, перекус, удобная обувь",
        description: "Лёгкий маршрут для знакомства с правилами движения группой.",
        joined: [],
        createdAt: now(),
        updatedAt: now()
      },
      {
        id: uid("hike"),
        title: "Экскурсия в краеведческий музей",
        date: "25 мая 2026",
        place: "Краеведческий музей",
        status: "open",
        take: "блокнот, ручка, телефон для фото",
        description: "Учебная экскурсия для сбора материалов о родном крае.",
        joined: [],
        createdAt: now(),
        updatedAt: now()
      }
    ],
    news: [
      {
        id: uid("news"),
        title: "Открыт набор идей для новых маршрутов",
        date: "Май 2026",
        text: "Участники клуба могут предложить поход или экскурсию через личный кабинет.",
        createdAt: now()
      }
    ],
    gallery: [],
    parentReviews: [
      {
        id: uid("review"),
        author: "Родитель участника",
        text: "Удобно, что на сайте есть расписание, памятка и правила безопасности. Видно, как организован клуб.",
        createdAt: now()
      },
      {
        id: uid("review"),
        author: "Родитель ученика 6 класса",
        text: "Ребёнок стал больше интересоваться природой и начал сам готовить рюкзак к прогулкам.",
        createdAt: now()
      }
    ],
    schedule: [
      { id: uid("schedule"), day: "Среда", time: "15:00", title: "Встреча клуба и обсуждение маршрутов", place: "Кабинет / место сбора" },
      { id: uid("schedule"), day: "Пятница", time: "15:30", title: "Подготовка к походам и инструктаж", place: "Кабинет / школьный двор" }
    ],
    team: [
      { id: uid("team"), role: "Руководитель клуба", name: "ФИО руководителя", text: "Планирует мероприятия и отвечает за безопасность." },
      { id: uid("team"), role: "Ответственный за маршрут", name: "Актив клуба", text: "Помогает готовить маршрут и отмечать важные точки." },
      { id: uid("team"), role: "Фотограф клуба", name: "Актив клуба", text: "Собирает фотоотчёты и материалы для сайта." }
    ],
    articles: [
      {
        id: uid("article"),
        title: "Как собрать рюкзак в поход",
        category: "Подготовка",
        text: "Берите только нужные вещи: воду, перекус, удобную обувь, дождевик, телефон и пакет для мусора."
      },
      {
        id: uid("article"),
        title: "Как вести себя в лесу",
        category: "Безопасность",
        text: "Не отходите от группы, не трогайте неизвестные растения и сообщайте взрослым, если стало плохо."
      },
      {
        id: uid("article"),
        title: "Что делать, если поход перенесли",
        category: "Организация",
        text: "Проверьте уведомления на сайте, новую дату и обновлённый список вещей."
      }
    ],
    monthRoute: {
      title: "Лесная тропа открытий",
      date: "Май 2026",
      place: "Сосновый бор",
      level: "Лёгкий маршрут",
      photo: "",
      description: "Маршрут месяца подходит для первого школьного похода и занятия по ориентированию."
    },
    notifications: []
  };
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb(), null, 2), "utf-8");
}

function readDb() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
}

function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

function safeText(value, max = 5000) {
  return String(value || "").trim().slice(0, max);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > MAX_BODY) {
        reject(new Error("Слишком большой запрос"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try { resolve(JSON.parse(body)); }
      catch { reject(new Error("Некорректный JSON")); }
    });
  });
}

function send(res, status, data, type = "application/json") {
  const body = type === "application/json" ? JSON.stringify(data) : data;
  res.writeHead(status, {
    "Content-Type": `${type}; charset=utf-8`,
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function sendError(res, status, message) {
  send(res, status, { error: message });
}

function getToken(req, urlObj = null) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice(7);
  if (urlObj) return urlObj.searchParams.get("token") || "";
  return "";
}

function getCurrentUser(req, db, urlObj = null) {
  const token = getToken(req, urlObj);
  if (!token) return null;
  const session = db.sessions.find(s => s.token === token);
  if (!session) return null;
  const user = db.users.find(u => u.id === session.userId) || null;
  if (user && user.blocked) return null;
  return user;
}

function publicUser(user, db) {
  const stats = userStats(user.id, db);
  return {
    id: user.id,
    name: user.name,
    group: user.group,
    login: user.login,
    role: user.role,
    blocked: Boolean(user.blocked),
    points: stats.points,
    level: stats.level,
    badges: stats.badges,
    createdAt: user.createdAt
  };
}

function isEditor(user) {
  return user && (user.role === "editor" || user.role === "admin");
}

function addNotification(db, userId, text, type = "info") {
  db.notifications.unshift({ id: uid("note"), userId, text, type, read: false, createdAt: now() });
}

function notifyEditors(db, text, type = "info") {
  db.users.filter(u => isEditor(u)).forEach(u => addNotification(db, u.id, text, type));
}

function notifyHikeParticipants(db, hike, text, type = "info") {
  (hike.joined || []).forEach(j => addNotification(db, j.userId, text, type));
}

function userStats(userId, db) {
  const ideas = db.ideas.filter(i => i.authorId === userId);
  const publishedIdeas = ideas.filter(i => i.status === "published");
  const likes = ideas.reduce((sum, i) => sum + ((i.likes || []).length), 0);
  const comments = db.posts.reduce((sum, p) => sum + (p.comments || []).filter(c => c.userId === userId).length, 0);
  const joined = db.hikes.filter(h => (h.joined || []).some(j => j.userId === userId)).length;
  const photos = (db.gallery || []).filter(g => g.authorId === userId).length;

  const points = ideas.length * 5 + publishedIdeas.length * 10 + likes * 1 + comments * 2 + joined * 7 + photos * 4;
  let level = "Новичок";
  if (points >= 80) level = "Эксперт маршрутов";
  else if (points >= 50) level = "Помощник клуба";
  else if (points >= 25) level = "Юный турист";
  else if (points >= 10) level = "Активный участник";

  const badges = [];
  if (ideas.length) badges.push("Автор идеи");
  if (publishedIdeas.length) badges.push("Опубликованный маршрут");
  if (joined) badges.push("Участник похода");
  if (comments) badges.push("Комментатор");
  if (likes >= 5) badges.push("Популярная идея");

  return { points, level, badges, ideas: ideas.length, publishedIdeas: publishedIdeas.length, likes, comments, joined, photos };
}

function sanitizeState(db, user) {
  const publicUsers = db.users
    .filter(u => u.role !== "editor")
    .map(u => publicUser(u, db))
    .sort((a, b) => b.points - a.points);

  return {
    me: user ? publicUser(user, db) : null,
    users: isEditor(user) ? db.users.map(u => publicUser(u, db)) : [],
    publicUsers,
    leaderboard: publicUsers.slice(0, 10),
    posts: db.posts,
    ideas: db.ideas,
    hikes: db.hikes.map(h => ({
      ...h,
      joined: isEditor(user) ? h.joined : (h.joined || []).map(j => ({ userId: j.userId, name: j.name, group: j.group, createdAt: j.createdAt }))
    })),
    news: db.news,
    gallery: db.gallery,
    parentReviews: db.parentReviews,
    schedule: db.schedule,
    team: db.team,
    articles: db.articles,
    monthRoute: db.monthRoute,
    notifications: user ? db.notifications.filter(n => n.userId === user.id).slice(0, 60) : []
  };
}

function mimeFor(file) {
  if (file.endsWith(".html")) return "text/html";
  if (file.endsWith(".js")) return "application/javascript";
  if (file.endsWith(".css")) return "text/css";
  if (file.endsWith(".png")) return "image/png";
  return "text/plain";
}

function csvEscape(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

async function handleApi(req, res, urlObj) {
  const pathname = decodeURIComponent(urlObj.pathname);
  const db = readDb();
  const user = getCurrentUser(req, db, urlObj);
  const editor = isEditor(user);

  if (req.method === "GET" && pathname === "/api/state") {
    return send(res, 200, sanitizeState(db, user));
  }

  if (req.method === "POST" && pathname === "/api/register") {
    const body = await parseBody(req);
    const name = safeText(body.name, 80);
    const group = safeText(body.group, 50);
    const login = safeText(body.login, 40).toLowerCase();
    const password = safeText(body.password, 120);

    if (name.length < 2 || login.length < 3 || password.length < 4) return sendError(res, 400, "Заполните имя, логин и пароль.");
    if (!/^[a-zа-я0-9._-]+$/i.test(login)) return sendError(res, 400, "Логин может содержать буквы, цифры, точку, дефис и подчёркивание.");
    if (db.users.some(u => u.login === login)) return sendError(res, 409, "Такой логин уже занят.");

    const newUser = { id: uid("user"), name, group, login, passwordHash: hashPassword(password), role: "user", blocked: false, createdAt: now() };
    db.users.push(newUser);
    const token = uid("token");
    db.sessions.push({ token, userId: newUser.id, createdAt: now() });
    addNotification(db, newUser.id, "Аккаунт создан. Теперь можно отправлять идеи и записываться на походы.", "ok");
    writeDb(db);
    return send(res, 200, { token, me: publicUser(newUser, db) });
  }

  if (req.method === "POST" && pathname === "/api/login") {
    const body = await parseBody(req);
    const login = safeText(body.login, 40).toLowerCase();
    const password = safeText(body.password, 120);
    const found = db.users.find(u => u.login === login);
    if (!found || !verifyPassword(password, found.passwordHash)) return sendError(res, 401, "Неверный логин или пароль.");
    if (found.blocked) return sendError(res, 403, "Аккаунт заблокирован редактором.");
    const token = uid("token");
    db.sessions.push({ token, userId: found.id, createdAt: now() });
    writeDb(db);
    return send(res, 200, { token, me: publicUser(found, db) });
  }

  if (req.method === "POST" && pathname === "/api/logout") {
    const token = getToken(req, urlObj);
    db.sessions = db.sessions.filter(s => s.token !== token);
    writeDb(db);
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && pathname === "/api/notifications/read") {
    if (!user) return sendError(res, 401, "Нужен вход.");
    db.notifications.forEach(n => { if (n.userId === user.id) n.read = true; });
    writeDb(db);
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && pathname === "/api/posts") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const b = await parseBody(req);
    const post = {
      id: uid("post"),
      title: safeText(b.title, 160),
      date: safeText(b.date, 80),
      place: safeText(b.place, 120),
      children: safeText(b.children, 120),
      level: safeText(b.level, 80),
      emoji: safeText(b.emoji, 8) || "🌲",
      photo: safeText(b.photo, 6000000),
      description: safeText(b.description, 4000),
      comments: [],
      createdAt: now(),
      updatedAt: now()
    };
    if (!post.title || !post.description) return sendError(res, 400, "Заполните название и описание.");
    db.posts.unshift(post);
    writeDb(db);
    return send(res, 200, post);
  }

  const postMatch = pathname.match(/^\/api\/posts\/([^/]+)$/);
  if (postMatch && req.method === "PUT") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const post = db.posts.find(p => p.id === postMatch[1]);
    if (!post) return sendError(res, 404, "Пост не найден.");
    const b = await parseBody(req);
    ["title", "date", "place", "children", "level", "emoji", "description"].forEach(k => {
      if (typeof b[k] !== "undefined") post[k] = safeText(b[k], k === "description" ? 4000 : 160);
    });
    if (typeof b.photo !== "undefined" && b.photo) post.photo = safeText(b.photo, 6000000);
    post.updatedAt = now();
    writeDb(db);
    return send(res, 200, post);
  }

  if (postMatch && req.method === "DELETE") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    db.posts = db.posts.filter(p => p.id !== postMatch[1]);
    writeDb(db);
    return send(res, 200, { ok: true });
  }

  const commentMatch = pathname.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (commentMatch && req.method === "POST") {
    if (!user) return sendError(res, 401, "Нужен вход.");
    const post = db.posts.find(p => p.id === commentMatch[1]);
    if (!post) return sendError(res, 404, "Пост не найден.");
    const b = await parseBody(req);
    const text = safeText(b.text, 1000);
    if (!text) return sendError(res, 400, "Комментарий пустой.");
    post.comments.unshift({ id: uid("comment"), userId: user.id, author: user.name, text, createdAt: now() });
    writeDb(db);
    return send(res, 200, post);
  }

  if (req.method === "POST" && pathname === "/api/ideas") {
    if (!user) return sendError(res, 401, "Нужен вход.");
    const b = await parseBody(req);
    const idea = {
      id: uid("idea"),
      title: safeText(b.title, 160),
      place: safeText(b.place, 120),
      group: safeText(b.group, 80),
      type: safeText(b.type, 40) || "Поход",
      description: safeText(b.description, 3000),
      photo: safeText(b.photo, 6000000),
      authorId: user.id,
      authorLogin: user.login,
      authorName: user.name,
      authorClass: user.group,
      status: "waiting",
      editorComment: "",
      likes: [],
      createdAt: now()
    };
    if (!idea.title || !idea.place || !idea.description) return sendError(res, 400, "Заполните название, место и описание.");
    db.ideas.unshift(idea);
    addNotification(db, user.id, "Идея отправлена редактору на проверку.", "ok");
    notifyEditors(db, `Новая идея от ${user.name}: «${idea.title}».`, "info");
    writeDb(db);
    return send(res, 200, idea);
  }

  const ideaLike = pathname.match(/^\/api\/ideas\/([^/]+)\/like$/);
  if (ideaLike && req.method === "POST") {
    if (!user) return sendError(res, 401, "Нужен вход.");
    const idea = db.ideas.find(i => i.id === ideaLike[1]);
    if (!idea) return sendError(res, 404, "Идея не найдена.");
    idea.likes = idea.likes || [];
    const idx = idea.likes.indexOf(user.id);
    if (idx >= 0) idea.likes.splice(idx, 1);
    else idea.likes.push(user.id);
    writeDb(db);
    return send(res, 200, idea);
  }

  const ideaMod = pathname.match(/^\/api\/ideas\/([^/]+)\/moderate$/);
  if (ideaMod && req.method === "POST") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const idea = db.ideas.find(i => i.id === ideaMod[1]);
    if (!idea) return sendError(res, 404, "Идея не найдена.");
    const b = await parseBody(req);
    const action = safeText(b.action, 30);
    idea.editorComment = safeText(b.editorComment, 1000);

    if (action === "publish") {
      idea.status = "published";
      if (!idea.editorComment) idea.editorComment = "Идея одобрена и опубликована.";
      db.posts.unshift({
        id: uid("post"),
        title: idea.title,
        date: "Идея участника",
        place: idea.place,
        children: idea.group,
        level: idea.type,
        emoji: idea.type === "Экскурсия" ? "🏛️" : "🌲",
        photo: idea.photo || "",
        description: `${idea.description} Предложил(а): ${idea.authorName}.`,
        comments: [],
        createdAt: now(),
        updatedAt: now()
      });
      addNotification(db, idea.authorId, `Ваша идея «${idea.title}» опубликована.`, "ok");
    } else if (action === "reject") {
      idea.status = "rejected";
      if (!idea.editorComment) idea.editorComment = "Идея пока не подходит для публикации.";
      addNotification(db, idea.authorId, `Ваша идея «${idea.title}» отклонена.`, "warn");
    } else if (action === "delete") {
      db.ideas = db.ideas.filter(i => i.id !== idea.id);
    }
    writeDb(db);
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && pathname === "/api/hikes") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const b = await parseBody(req);
    const hike = {
      id: uid("hike"),
      title: safeText(b.title, 160),
      date: safeText(b.date, 80),
      place: safeText(b.place, 120),
      status: safeText(b.status, 20) || "open",
      take: safeText(b.take, 500),
      description: safeText(b.description, 3000),
      joined: [],
      createdAt: now(),
      updatedAt: now()
    };
    db.hikes.unshift(hike);
    writeDb(db);
    return send(res, 200, hike);
  }

  const hikeMatch = pathname.match(/^\/api\/hikes\/([^/]+)$/);
  if (hikeMatch && req.method === "PUT") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const hike = db.hikes.find(h => h.id === hikeMatch[1]);
    if (!hike) return sendError(res, 404, "Поход не найден.");
    const old = { date: hike.date, place: hike.place, status: hike.status, title: hike.title };
    const b = await parseBody(req);
    ["title", "date", "place", "status", "take", "description"].forEach(k => {
      if (typeof b[k] !== "undefined") hike[k] = safeText(b[k], k === "description" ? 3000 : 500);
    });
    hike.updatedAt = now();

    if (old.date !== hike.date || old.place !== hike.place || old.status !== hike.status || old.title !== hike.title) {
      notifyHikeParticipants(db, hike, `Изменения в походе «${old.title}»: проверьте дату, место или статус.`, "warn");
    }

    writeDb(db);
    return send(res, 200, hike);
  }

  if (hikeMatch && req.method === "DELETE") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    db.hikes = db.hikes.filter(h => h.id !== hikeMatch[1]);
    writeDb(db);
    return send(res, 200, { ok: true });
  }

  const hikeJoin = pathname.match(/^\/api\/hikes\/([^/]+)\/join$/);
  if (hikeJoin && req.method === "POST") {
    if (!user) return sendError(res, 401, "Нужен вход.");
    const hike = db.hikes.find(h => h.id === hikeJoin[1]);
    if (!hike) return sendError(res, 404, "Поход не найден.");
    if (hike.status !== "open") return sendError(res, 400, "Запись закрыта.");
    const b = await parseBody(req);
    const form = b.form || {};
    hike.joined = hike.joined || [];
    const exists = hike.joined.find(j => j.userId === user.id);

    if (exists) {
      hike.joined = hike.joined.filter(j => j.userId !== user.id);
      addNotification(db, user.id, `Запись на «${hike.title}» отменена.`, "info");
    } else {
      hike.joined.push({
        userId: user.id,
        name: user.name,
        group: user.group,
        parentPhone: safeText(form.parentPhone, 80),
        health: safeText(form.health, 500),
        experience: safeText(form.experience, 500),
        createdAt: now()
      });
      addNotification(db, user.id, `Вы записаны на поход «${hike.title}».`, "ok");
      notifyEditors(db, `${user.name} записался/записалась на «${hike.title}».`, "info");
    }
    writeDb(db);
    return send(res, 200, hike);
  }

  const csvMatch = pathname.match(/^\/api\/hikes\/([^/]+)\/participants\.csv$/);
  if (csvMatch && req.method === "GET") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const hike = db.hikes.find(h => h.id === csvMatch[1]);
    if (!hike) return sendError(res, 404, "Поход не найден.");
    const rows = [
      ["Имя", "Класс/группа", "Телефон родителя", "Опыт", "Здоровье/ограничения", "Дата записи"],
      ...(hike.joined || []).map(j => [j.name, j.group, j.parentPhone, j.experience, j.health, j.createdAt])
    ];
    const csv = "\ufeff" + rows.map(row => row.map(csvEscape).join(";")).join("\n");
    res.writeHead(200, {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="participants-${hike.id}.csv"`
    });
    res.end(csv);
    return;
  }

  if (req.method === "POST" && pathname === "/api/news") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const b = await parseBody(req);
    const item = { id: uid("news"), title: safeText(b.title, 160), date: safeText(b.date, 80), text: safeText(b.text, 3000), createdAt: now() };
    db.news.unshift(item);
    writeDb(db);
    return send(res, 200, item);
  }

  const blockMatch = pathname.match(/^\/api\/users\/([^/]+)\/toggle-block$/);
  if (blockMatch && req.method === "POST") {
    if (!editor) return sendError(res, 403, "Нужны права редактора.");
    const target = db.users.find(u => u.id === blockMatch[1]);
    if (!target) return sendError(res, 404, "Пользователь не найден.");
    if (target.role === "editor") return sendError(res, 400, "Редактора нельзя заблокировать.");
    target.blocked = !target.blocked;
    if (target.blocked) {
      db.sessions = db.sessions.filter(s => s.userId !== target.id);
      addNotification(db, target.id, "Ваш аккаунт заблокирован редактором.", "warn");
    }
    writeDb(db);
    return send(res, 200, publicUser(target, db));
  }

  return sendError(res, 404, "API route not found");
}

function serveStatic(req, res, pathname) {
  const filePath = pathname === "/" ? path.join(PUBLIC_DIR, "index.html") : path.join(PUBLIC_DIR, pathname);
  const normalized = path.normalize(filePath);
  if (!normalized.startsWith(PUBLIC_DIR)) return sendError(res, 403, "Forbidden");
  fs.readFile(normalized, (err, data) => {
    if (err) return sendError(res, 404, "Not found");
    send(res, 200, data, mimeFor(normalized));
  });
}

ensureDb();

http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host}`);
    const pathname = decodeURIComponent(urlObj.pathname);
    if (pathname.startsWith("/api/")) return await handleApi(req, res, urlObj);
    serveStatic(req, res, pathname);
  } catch (err) {
    sendError(res, 500, err.message || "Server error");
  }
}).listen(PORT, () => {
  console.log(`Мир вокруг нас запущен: http://localhost:${PORT}`);
  console.log("Редактор: admin / mir2026");
});
