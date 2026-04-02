let currentFilter = 'all'; 
let allTasks = [];         

function show(panel) {
    document.getElementById('loginPanel').style.display = panel === 'login' ? 'block' : 'none';
    document.getElementById('appPanel').style.display = panel === 'app' ? 'block' : 'none';
}

function renderTasks(list) {
    allTasks = list;
    const ul = document.getElementById('taskList');
    ul.innerHTML = '';

    let filteredList = list;
    if (currentFilter === 'pending') {
        filteredList = list.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredList = list.filter(t => t.completed);
    }

    filteredList.sort((a, b) => {
        return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
    });

    filteredList.forEach(t => {
        const li = document.createElement('li');

        const title = document.createElement('span');
        title.className = 'task-title';
        title.textContent = t.title;
        if (t.completed) title.style.textDecoration = 'line-through';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !!t.completed;
        cb.addEventListener('change', async () => {
            await fetch(`/tasks/${t.id}`, {
                method: 'PUT',
                headers: { 'Content-type': 'application/json' },
                body: JSON.stringify({ title: t.title, completed: cb.checked })
            });
            await fetchTasks();
        });


        const editBtn = document.createElement('button');
        editBtn.textContent = 'Editar';
        editBtn.style.width = 'auto';
        editBtn.style.margin = '0 5px';
        editBtn.addEventListener('click', async () => {
            const novoTexto = prompt('Edite a tarefa:', t.title);
            if (novoTexto === null || novoTexto.trim() === '') return;
            
            await fetch(`/tasks/${t.id}`, {
                method: 'PUT',
                headers: { 'Content-type': 'application/json' },
                body: JSON.stringify({ 
                    title: novoTexto.trim(), 
                    completed: t.completed
                })
            });
            await fetchTasks();
        });

        const del = document.createElement('button');
        del.textContent = 'Excluir';
        del.style.width = 'auto';
        del.style.margin = '0 5px';
        del.addEventListener('click', async () => {
            if(confirm('Deseja excluir esta tarefa?')) {
                await fetch(`/tasks/${t.id}`, { method: 'DELETE' });
                await fetchTasks();
            }
        });
        

        const actions = document.createElement('div');
        actions.style.display = 'flex';
        actions.style.alignItems = 'center';
        actions.appendChild(cb);
        actions.appendChild(editBtn);
        actions.appendChild(del);

        li.appendChild(title);
        li.appendChild(actions);
        ul.appendChild(li);
    });
}

async function fetchTasks() {
    const res = await fetch('/tasks');
    if (res.status === 401) {
        show('login');
        return;
    }
    const data = await res.json();
    renderTasks(data);
}


async function checkAuthAndInit() {
    const me = await fetch('/me');
    if (me.ok) {
        show('app');
        await fetchTasks();
    } else {
        show('login');
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const btnLogin = document.getElementById('btnLogin');
    const btnAdd = document.getElementById('btnAdd');
    const btnLogout = document.getElementById('btnLogout');
    
    const btnTodos = document.getElementById('btntodos');
    const btnPendentes = document.getElementById('btnpendetes');
    const btnConcluida = document.getElementById('btnconcluida');

    const username = document.getElementById('username');
    const password = document.getElementById('password');
    const loginMsg = document.getElementById('loginMsg');
    const newTask = document.getElementById('newTask');

    btnLogin.addEventListener('click', async () => {
        loginMsg.style.display = 'none';
        const res = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-type': 'application/json' },
            body: JSON.stringify({
                username: (username.value || '').trim(),
                password: (password.value || '').trim()
            })
        });

        if (!res.ok) {
            loginMsg.textContent = 'Credenciais Inválidas';
            loginMsg.style.display = 'block';
            return;
        }
        show('app');
        await fetchTasks();
    });

    
    btnLogout.addEventListener('click', async () => {
        await fetch('/logout', { method: 'POST' });
        show('login');
    });

    btnAdd.addEventListener('click', async () => {
        const title = (newTask.value || '').trim();
        if (!title) return;

        const res = await fetch('/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, completed: false })
        });

        if (res.status === 401) {
            show('login');
            return;
        }

        newTask.value = '';
        await fetchTasks();
    });

    btnTodos.addEventListener('click', () => {
        currentFilter = 'all';
        renderTasks(allTasks);
    });

    btnPendentes.addEventListener('click', () => {
        currentFilter = 'pending';
        renderTasks(allTasks);
    });

    btnConcluida.addEventListener('click', () => {
        currentFilter = 'completed';
        renderTasks(allTasks);
    });

    await checkAuthAndInit();
});
