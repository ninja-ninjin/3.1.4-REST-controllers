//Константы
const API_BASE_URL = 'http://localhost:8080/users';
const MODAL_MODES = {
    EDIT: 'edit',
    DELETE: 'delete'
};
let currentModalMode = MODAL_MODES.EDIT;

//Инициализация
$(document).ready(function() {
    loadUsers();
    setupEventListeners();
});

//Обработчики кнопок
function setupEventListeners() {
    $('#addNewUserBtn').click(addNewUserHandler);
    $('#saveChangesBtn').click(editUser);
}

function addNewUserHandler() {
    saveUser();
    $('#newUserForm').trigger('reset');
    $('#users-table-tab').tab('show');
}

function tableButtonClickHandler(event) {
    prepareFormModal(event.currentTarget);
}

//Работа с модальным окном
function prepareFormModal(buttonElement) {
    fillFormModal(buttonElement);
    const buttonMode = $(buttonElement).data('btn-type');
    
    if (currentModalMode !== buttonMode) {
        updateModalConfiguration(buttonMode);
        currentModalMode = buttonMode;
    }
}

function updateModalConfiguration(mode) {
    if (mode === MODAL_MODES.EDIT) {
        configureForEdit();
    } else {
        configureForDelete();
    }
}

async function fillFormModal(buttonElement) {
    const userId = $(buttonElement).data('user-id');
    const user = await loadUserById(userId);

    if (!user) return;

    $('#idModal').val(user.id);
    $('#firstNameModal').val(user.firstName);
    $('#lastNameModal').val(user.lastName);
    $('#ageModal').val(user.age);
    $('#emailModal').val(user.email);
    
    $('#rolesModal option').prop('selected', false);
    user.roles.forEach(function(role) {
        $(`#rolesModal option[value="${role.id}"]`).prop('selected', true);
    });
}

function configureForEdit() {
    $('#userModalTitle').text('Edit User');

    disableFormFields(false);
    
    $('#saveChangesBtn')
        .removeClass('btn-danger')
        .addClass('btn-primary')
        .text('Edit')
        .off('click')
        .on('click', editUser);
}

function configureForDelete() {
    $('#userModalTitle').text('Delete User');

    disableFormFields(true);
    
    $('#saveChangesBtn')
        .removeClass('btn-primary')
        .addClass('btn-danger')
        .text('Delete')
        .off('click')
        .on('click', deleteUser);
}

function disableFormFields(flag) {
    const $inputs = $('#userModalForm input:not(#idModal, [name="_csrf"])');
    const $selects = $('#userModalForm select');

    $inputs.prop('readonly', flag).prop('disabled', flag);
    $selects.prop('disabled', flag);

    $('#passwordModalGroup').prop('hidden', flag);
}

//CRUD операции
async function editUser() {
    const userData = getUserDataFromModalForm();
    
    try {
        const response = await fetch(`${API_BASE_URL}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        $('#userModal').modal('hide');
        loadUsers();
        
    } catch (error) {
        console.error("Error updating user: ", error);
        showErrorMessage('Failed to update user');
    }
}

async function saveUser() {
    const userData = getUserDataFromNewForm();
    
    try {
        const response = await fetch(`${API_BASE_URL}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        loadUsers();
        
    } catch (error) {
        console.error("Error creating user: ", error);
        showErrorMessage('Failed to create user');
    }
}

async function deleteUser() {
    const id = $('#idModal').val();
    
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        $('#userModal').modal('hide');
        loadUsers();
        
    } catch (error) {
        console.error("Error deleting user: ", error);
        showErrorMessage('Failed to delete user');
    }
}

//Получение данных пользователя из модальной формы
function getUserDataFromModalForm() {
    const selectedRoles = $('#rolesModal').val();
    
    return {
        id: $('#idModal').val(),
        firstName: $('#firstNameModal').val(),
        lastName: $('#lastNameModal').val(),
        age: $('#ageModal').val(),
        email: $('#emailModal').val(),
        password: $('#passwordModal').val(),
        roles: selectedRoles.map(id => ({
            id: id,
            name: $(`#rolesModal option[value="${id}"]`).text()
        }))
    };
}

//Получение данных пользователя из формы создания
function getUserDataFromNewForm() {
    const selectedRoles = $('#roles').val();
    
    return {
        id: $('#id').val(),
        firstName: $('#firstName').val(),
        lastName: $('#lastName').val(),
        age: $('#age').val(),
        email: $('#email').val(),
        password: $('#password').val(),
        roles: selectedRoles.map(id => ({
            id: id,
            name: $(`#roles option[value="${id}"]`).text()
        }))
    };
}

async function loadUserById(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const user = await response.json();
        return user;
        
    } catch (error) {
        console.error("Error loading user: ", error);
        showErrorMessage(`Failed to load user with ID: ${id}`);
        return null;
    }
}

//Загрузка таблицы
async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE_URL}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const users = await response.json();
        populateTable(users);
        
    } catch (error) {
        console.error("Error loading users: ", error);
        showErrorMessage('Failed to load users');
    }
    loadCurrentUserData();
}

function populateTable(users) {
    const $tbody = $('#users-table-body');
    $tbody.empty();

    if (!users || users.length === 0) {
        $tbody.append('<tr><td colspan="8" class="text-center">No users found</td></tr>');
        return;
    }

    $.each(users, function(index, user) {
        const row = createTableRowWithButtons(user);
        $tbody.append(row);
    });

    $tbody.on('click', '.btn', function(event) {
        prepareFormModal(event.currentTarget)
    });
}

function createTableRowWithButtons(user) {
    const rolesText = getRolesString(user.roles);
    return `
        <tr>
            <td>${user.id}</td>
            <td>${escapeHtml(user.firstName)}</td>
            <td>${escapeHtml(user.lastName)}</td>
            <td>${user.age}</td>
            <td>${escapeHtml(user.email)}</td>
            <td>${escapeHtml(rolesText)}</td>
            <td>
                <button type="button" class="btn btn-info" 
                    data-btn-type="edit"
                    data-toggle="modal" 
                    data-target="#userModal"
                    data-user-id="${user.id}">
                    Edit
                </button>
            </td>
            <td>
                <button type="button" class="btn btn-danger" 
                    data-btn-type="delete"
                    data-toggle="modal" 
                    data-target="#userModal"
                    data-user-id="${user.id}">
                    Delete
                </button>
            </td>
        </tr>`;
}

function createTableRow(user) {
    const rolesText = getRolesString(user.roles);
    return `
        <tr>
            <td>${user.id}</td>
            <td>${escapeHtml(user.firstName)}</td>
            <td>${escapeHtml(user.lastName)}</td>
            <td>${user.age}</td>
            <td>${escapeHtml(user.email)}</td>
            <td>${escapeHtml(rolesText)}</td>
        </tr>`;
}

//Заполнение информации о пользователе
async function loadCurrentUserData() {
    const titleUserName = $('#titleUserName');
    const titleRoles = $('#titleRoles');
    const aboutUser = $('#aboutUserTableBody');

    const currentUserId = titleUserName.data('user-id');
    const currentUser = await loadUserById(currentUserId);

    titleUserName.text(currentUser.email);
    titleRoles.text(getRolesString(currentUser.roles));

    aboutUser.empty();
    const row = createTableRow(currentUser);
    aboutUser.append(row);
}

//Дополнительные функции
function getRolesString(roles) {
    return roles.map(r => r.name.replace('ROLE_', '')).join(' ') || 'No roles';
}

function showErrorMessage(message) {
    console.error('Error:', message);
    alert(message);
}

function escapeHtml(text) {
    if (!text) return '';
    return $('<div>').text(text).html();
}