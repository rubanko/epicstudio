const greetings = {
  morning: "Добрий ранок",
  day: "Добрий день",
  evening: "Добрий вечір"
};

const users = {
  kostya: {
    name: "Костянтин Рубан",
    avatarKey: "avatar_kostya",
    defaultAvatar: "default-avatar.png",
    password: "Полтава"
  },
  arsen: {
    name: "Арсеній Чуб",
    avatarKey: "avatar_arsen",
    defaultAvatar: "default-avatar.png",
    password: "17.07.14"
  }
};

// Повертає ключ для зберігання чату в localStorage
function getChatKey(user1, user2) {
  return [user1, user2].sort().join('_');
}

let currentUser = null;  // ключ поточного юзера
let activeChatUser = null; // ключ співрозмовника
let editMessageId = null; // id повідомлення, що редагується

function getGreeting() {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return greetings.morning;
  if (hour >= 12 && hour < 16) return greetings.day;
  return greetings.evening;
}

// Завантаження аватарки з localStorage або дефолтної
function loadAvatar(userKey) {
  const user = users[userKey];
  const saved = localStorage.getItem(user.avatarKey);
  return saved || user.defaultAvatar;
}

// Збереження аватарки в localStorage
function saveAvatar(userKey, dataUrl) {
  const user = users[userKey];
  localStorage.setItem(user.avatarKey, dataUrl);
  users[userKey].avatar = dataUrl;
}

// Оновлення аватарів на UI
function updateAvatarsUI() {
  for (const key in users) {
    const pic = document.getElementById(`pic-${key}`);
    if (pic) pic.src = loadAvatar(key);
  }
  if(currentUser) {
    document.getElementById('avatar').src = loadAvatar(currentUser);
  }
  if(activeChatUser){
    document.getElementById('chatAvatar').src = loadAvatar(activeChatUser);
  }
}

function login() {
  const usernameInput = document.getElementById("usernameInput").value.toLowerCase();
  const passwordInput = document.getElementById("passwordInput").value;
  
  let foundUser = null;
  for (const key in users) {
    if (usernameInput.includes(key) && passwordInput === users[key].password) {
      foundUser = key;
      break;
    }
  }
  
  if (foundUser) {
    currentUser = foundUser;
    document.getElementById("loginScreen").style.display = "none";
    document.getElementById("mainScreen").style.display = "block";
    document.getElementById("greeting").textContent = `${getGreeting()}, ${users[currentUser].name}!`;
    updateAvatarsUI();
  } else {
    alert("Невірний логін або пароль");
  }
}

function toggleUserList() {
  const list = document.getElementById("userList");
  list.style.display = list.style.display === "none" ? "block" : "none";
}

function toggleChat() {
  const chat = document.getElementById("chat");
  chat.style.display = chat.style.display === "none" ? "flex" : "none";
  if (activeChatUser) {
    loadChatMessages();
  }
}

function openChatWith(userKey) {
  if (userKey === currentUser) {
    alert("Не можна чатитись з самим собою!");
    return;
  }
  activeChatUser = userKey;
  document.getElementById("chatUserName").textContent = users[userKey].name;
  document.getElementById("chatAvatar").src = loadAvatar(userKey);
  document.getElementById("chat").style.display = "flex";
  loadChatMessages();
}

function loadChatMessages() {
  const chatMessages = document.getElementById("chatMessages");
  chatMessages.innerHTML = "";
  const chatKey = getChatKey(currentUser, activeChatUser);
  const messages = JSON.parse(localStorage.getItem(chatKey) || "[]");
  messages.forEach(msg => {
    chatMessages.appendChild(createMessageElement(msg));
  });
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function createMessageElement(msg) {
  const isSent = msg.from === currentUser;
  const div = document.createElement("div");
  div.className = `message ${isSent ? "sent" : "received"}`;
  div.dataset.id = msg.id;

  const avatar = document.createElement("img");
  avatar.className = "message-avatar";
  avatar.src = loadAvatar(msg.from);
  div.appendChild(avatar);

  if(editMessageId === msg.id) {
    // Режим редагування
    const input = document.createElement("input");
    input.type = "text";
    input.value = msg.text;
    input.className = "edit-input";
    input.onkeydown = (e) => {
      if (e.key === "Enter") {
        saveEditedMessage(msg.id, input.value);
      } else if (e.key === "Escape") {
        cancelEditing();
      }
    };
    div.appendChild(input);
    input.focus();
  } else {
    const content = document.createElement("div");
    content.className = "message-content";
    content.textContent = `${users[msg.from].name} написав:\n${msg.text}`;
    div.appendChild(content);

    // Три крапки меню, якщо це наше повідомлення
    if (isSent) {
      const menu = document.createElement("div");
      menu.className = "message-menu";
      menu.textContent = "⋮";
      menu.onclick = (e) => {
        e.stopPropagation();
        toggleMenuOptions(msg.id, div);
      };
      div.appendChild(menu);

      // Створити меню опцій
      const options = document.createElement("div");
      options.className = "menu-options";
      options.style.display = "none";

      const editBtn = document.createElement("button");
      editBtn.textContent = "Редагувати";
      editBtn.onclick = (e) => {
        e.stopPropagation();
        startEditing(msg.id);
      };

      const delBtn = document.createElement("button");
      delBtn.textContent = "Видалити";
      delBtn.onclick = (e) => {
        e.stopPropagation();
        deleteMessage(msg.id);
      };

      options.appendChild(editBtn);
      options.appendChild(delBtn);
      div.appendChild(options);
    }
  }

  return div;
}

function toggleMenuOptions(id, messageDiv) {
  const options = messageDiv.querySelector(".menu-options");
  if (!options) return;
  options.style.display = options.style.display === "block" ? "none" : "block";

  // Закрити меню, якщо клікаємо поза ним
  document.addEventListener("click", function onDocClick(e) {
    if (!messageDiv.contains(e.target)) {
      options.style.display = "none";
      document.removeEventListener("click", onDocClick);
    }
  });
}

function sendMessage() {
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  if(editMessageId !== null) {
    // Якщо редагуємо повідомлення
    saveEditedMessage(editMessageId, text);
    return;
  }

  const chatKey = getChatKey(currentUser, activeChatUser);
  const messages = JSON.parse(localStorage.getItem(chatKey) || "[]");
  const newMessage = {
    id: Date.now(),
    from: currentUser,
    to: activeChatUser,
    text,
    timestamp: new Date().toISOString()
  };
  messages.push(newMessage);
  localStorage.setItem(chatKey, JSON.stringify(messages));
  input.value = "";
  loadChatMessages();
}

function startEditing(messageId) {
  editMessageId = messageId;
  loadChatMessages();
}

function saveEditedMessage(messageId, newText) {
  if (!newText.trim()) {
    alert("Повідомлення не може бути порожнім.");
    return;
  }
  const chatKey = getChatKey(currentUser, activeChatUser);
  const messages = JSON.parse(localStorage.getItem(chatKey) || "[]");
  const msgIndex = messages.findIndex(m => m.id === messageId);
  if (msgIndex !== -1) {
    messages[msgIndex].text = newText;
    localStorage.setItem(chatKey, JSON.stringify(messages));
  }
  editMessageId = null;
  loadChatMessages();
}

function cancelEditing() {
  editMessageId = null;
  loadChatMessages();
}

function deleteMessage(messageId) {
  if(!confirm("Ви впевнені, що хочете видалити це повідомлення?")) return;
  const chatKey = getChatKey(currentUser, activeChatUser);
  let messages = JSON.parse(localStorage.getItem(chatKey) || "[]");
  messages = messages.filter(m => m.id !== messageId);
  localStorage.setItem(chatKey, JSON.stringify(messages));
  loadChatMessages();
}

// Зміна аватарки
function changeAvatar(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    saveAvatar(currentUser, e.target.result);
    updateAvatarsUI();
  };
  reader.readAsDataURL(file);
}

// При завантаженні сторінки встановити аватарки
window.onload = () => {
  for(const key in users){
    users[key].avatar = loadAvatar(key);
  }
  updateAvatarsUI();
};
