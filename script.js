// ======================================================
// DAILY PLANNER
// ======================================================


// ==========================
// DOM ELEMENTS
// ==========================
const progressText = document.getElementById("progressText");

const progressFill = document.getElementById("progressFill");
const taskInput = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");

const filterButtons = document.querySelectorAll(".filter-btn");


// ==========================
// APPLICATION STATE
// ==========================

let tasks = [];

let currentFilter = "all";


// ==========================
// INITIALIZE
// ==========================

init();

function init(){

    loadTasks();

    addEventListeners();

    renderTasks();

}


// ==========================
// EVENTS
// ==========================

function addEventListeners(){

    addBtn.addEventListener("click", addTask);

    taskInput.addEventListener("keydown", function(event){

        if(event.key === "Enter"){

            addTask();

        }

    });

    taskList.addEventListener("click", handleTaskClick);

    document.addEventListener("click", handleOutsideClick);

    filterButtons.forEach(function(button){

        button.addEventListener("click", function(){

            currentFilter = this.dataset.filter;

            updateFilterButtons();

            renderTasks();

        });

    });

}


// ==========================
// ADD TASK
// ==========================

function addTask(){

    const text = taskInput.value.trim();

    if(text === ""){

        alert("Please enter a task.");

        return;

    }

    const task = {

        id: Date.now(),

        text: text,

        completed: false

    };

    tasks.push(task);

    saveTasks();

    renderTasks();

    taskInput.value = "";

    taskInput.focus();

}


// ==========================
// PLACEHOLDERS
// ==========================
// ==========================
// RENDER TASKS
// ==========================

function renderTasks(){

    taskList.innerHTML = "";

    const filteredTasks = getFilteredTasks();

    if(filteredTasks.length === 0){

        showEmptyState();

        return;

    }

    filteredTasks.forEach(function(task){

        const li = document.createElement("li");

        li.className = "task";

        li.dataset.id = task.id;

        if(task.completed){

            li.classList.add("completed-task");

        }

        li.innerHTML = `

            <div class="task-content">

                <div class="task-title ${task.completed ? "completed" : ""}">

                    ${task.text}

                </div>

                <div class="task-buttons">

                    <button
                        class="complete-btn"
                        data-id="${task.id}"
                    >

                        ${task.completed ? "Undo" : "Complete"}

                    </button>

                    <button
                        class="edit-btn"
                        data-id="${task.id}"
                    >

                        Edit

                    </button>

                    <button
                        class="delete-btn"
                        data-id="${task.id}"
                    >

                        Delete

                    </button>

                </div>

            </div>

        `;

        taskList.appendChild(li);

    });

}
// ==========================
// FILTER TASKS
// ==========================

function getFilteredTasks(){

    if(currentFilter === "active"){

        return tasks.filter(function(task){

            return !task.completed;

        });

    }

    if(currentFilter === "completed"){

        return tasks.filter(function(task){

            return task.completed;

        });

    }

    return tasks;

}
// ==========================
// EMPTY STATE
// ==========================

function showEmptyState(){

    taskList.innerHTML = `

        <div class="empty-state">

            <h3>

                Nothing planned yet

            </h3>

            <p>

                Start by adding your first task.

            </p>

        </div>

    `;

}
// ==========================
// FILTER BUTTON UI
// ==========================

function updateFilterButtons(){

    filterButtons.forEach(function(button){

        button.classList.remove("active");

        if(button.dataset.filter === currentFilter){

            button.classList.add("active");

        }

    });
}
// ==========================
// HANDLE TASK CLICK
// ==========================

function handleTaskClick(event){

    const target = event.target;

    const id = Number(target.dataset.id);

    if(target.classList.contains("delete-btn")){

        deleteTask(id);

        return;

    }

    if(target.classList.contains("complete-btn")){

        toggleComplete(id);

        return;

    }

    if(target.classList.contains("edit-btn")){

        editTask(id);

        return;

    }

}
// ==========================
// DELETE TASK
// ==========================

function deleteTask(id){

    tasks = tasks.filter(function(task){

        return task.id !== id;

    });

    saveTasks();

    renderTasks();

}
// ==========================
// COMPLETE TASK
// ==========================

function toggleComplete(id){

    tasks.forEach(function(task){

        if(task.id === id){

            task.completed = !task.completed;

        }

    });

    saveTasks();

    renderTasks();

}
// ==========================
// EDIT TASK
// ==========================

function editTask(id){

    const task = tasks.find(function(task){

        return task.id === id;

    });

    if(!task){

        return;

    }

    const li = document.querySelector(`.task[data-id="${id}"]`);

    const title = li.querySelector(".task-title");

    const buttons = li.querySelector(".task-buttons");

    title.innerHTML = `

        <input
            class="edit-input"
            type="text"
            value="${task.text}"
        >

    `;

    buttons.innerHTML = `

        <button class="save-btn">

            Save

        </button>

        <button class="cancel-btn">

            Cancel

        </button>

    `;

    const input = li.querySelector(".edit-input");

    input.focus();

    input.select();

    const saveButton = li.querySelector(".save-btn");

    const cancelButton = li.querySelector(".cancel-btn");

    saveButton.addEventListener("click", function(){

        const newText = input.value.trim();

        if(newText === ""){

            alert("Task cannot be empty.");

            return;

        }

        task.text = newText;

        saveTasks();

        renderTasks();

    });

    cancelButton.addEventListener("click", function(){

        renderTasks();

    });

    input.addEventListener("keydown", function(event){

        if(event.key === "Enter"){

            saveButton.click();

        }

        if(event.key === "Escape"){

            renderTasks();

        }

    });

}
// ==========================
// MOBILE TAP
// ==========================

function handleOutsideClick(event){

    const task = event.target.closest(".task");

    if(task){

        document.querySelectorAll(".task").forEach(function(item){

            if(item !== task){

                item.classList.remove("open");

            }

        });

        task.classList.toggle("open");

    }

    else{

        document.querySelectorAll(".task").forEach(function(item){

            item.classList.remove("open");

        });

    }

}

// ==========================
// SAVE TASKS
// ==========================

function saveTasks(){

    localStorage.setItem(

        "dailyPlannerTasks",

        JSON.stringify(tasks)

    );

}

// ==========================
// LOAD TASKS
// ==========================

function loadTasks(){

    const savedTasks = localStorage.getItem("dailyPlannerTasks");

    if(savedTasks){

        tasks = JSON.parse(savedTasks);

    }

}
function updateProgress(){

    const total = tasks.length;

    const completed = tasks.filter(function(task){

        return task.completed;

    }).length;

    progressText.textContent = `${completed} / ${total} Completed`;

    if(total === 0){

        progressFill.style.width = "0%";

        return;

    }

    progressFill.style.width = `${completed/total*100}%`;

}