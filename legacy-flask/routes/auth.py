from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_user, logout_user, login_required, current_user
from models import db, User
from forms import LoginForm, RegisterForm, EditProfileForm, ChangePasswordForm
from logger import log_action

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    """Сторінка входу"""
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))
    
    form = LoginForm()
        
    if form.validate_on_submit():
        # Видаляємо пробіли, які Chrome може додавати при автозаповненні
        username = form.username.data.strip() if form.username.data else ""
        password = form.password.data
        user = User.query.filter_by(username=username).first()
        
        if user and user.check_password(password):
            # Перевірка чи користувач не заблокований
            if user.is_blocked:
                log_action("Спроба входу заблокованого користувача", f"username: '{user.username}'")
                flash('Ваш акаунт заблоковано. Зверніться до адміністратора.', 'error')
                return redirect(url_for('auth.login'))
            
            login_user(user, remember=form.remember_me.data)
            log_action("Успішний вхід", f"username: '{user.username}'")
            flash(f'Вітаємо, {user.username}!', 'success')
            next_page = request.args.get('next')
            return redirect(next_page) if next_page else redirect(url_for('main.index'))
        else:
            if user:
                form.password.errors.append('Невірний пароль')
                log_action("Невдала спроба входу (невірний пароль)", f"username: '{username}'")
            else:
                form.username.errors.append('Користувач з таким ім\'ям не знайдено')
                log_action("Невдала спроба входу (користувача не знайдено)", f"username: '{username}'")
    elif request.method == 'POST':
        log_action("Помилка валідації форми входу", f"errors: {form.errors}", level='warning')
    
    return render_template('login.html', form=form)


@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    """Сторінка реєстрації"""
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))
    
    form = RegisterForm()
    if form.validate_on_submit():
        try:
            # Видаляємо пробіли для уникнення проблем з автозаповненням
            user = User(
                username=form.username.data.strip() if form.username.data else "",
                email=form.email.data.strip() if form.email.data else "",
                city=form.city.data,
                institution=form.institution.data
            )
            user.set_password(form.password.data)
            db.session.add(user)
            db.session.commit()
            log_action("Реєстрація нового користувача", f"username: '{user.username}', email: '{user.email}', city: '{user.city}'")
            flash('Реєстрація успішна! Тепер ви можете увійти.', 'success')
            return redirect(url_for('auth.login'))
        except Exception as e:
            db.session.rollback()
            # Якщо виникла неочікувана помилка (наприклад, БД), показуємо загальне повідомлення
            flash('Помилка при реєстрації. Можливо, дані вже існують або виникла технічна проблема.', 'error')
            log_action("Помилка реєстрації", f"username: '{form.username.data}', email: '{form.email.data}', error: {e}", level='error')
            return render_template('register.html', form=form)
    elif request.method == 'POST':
        log_action("Помилка валідації форми реєстрації", f"errors: {form.errors}", level='warning')
    
    return render_template('register.html', form=form)


@auth_bp.route('/logout')
@login_required
def logout():
    """Вихід"""
    log_action("Вихід із системи", f"username: '{current_user.username}'")
    logout_user()
    flash('Ви вийшли з системи', 'info')
    return redirect(url_for('main.index'))


@auth_bp.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    """Сторінка профілю користувача"""
    edit_form = EditProfileForm(
        original_username=current_user.username,
        original_email=current_user.email,
        obj=current_user
    )
    password_form = ChangePasswordForm()
    
    # Обробка форми редагування профілю
    if edit_form.validate_on_submit() and 'edit_profile' in request.form:
        current_user.username = edit_form.username.data.strip() if edit_form.username.data else ""
        current_user.email = edit_form.email.data.strip() if edit_form.email.data else ""
        current_user.city = edit_form.city.data
        current_user.institution = edit_form.institution.data
        db.session.commit()
        flash('Профіль успішно оновлено!', 'success')
        return redirect(url_for('auth.profile'))
    
    # Обробка форми зміни паролю
    if password_form.validate_on_submit() and 'change_password' in request.form:
        if not current_user.check_password(password_form.current_password.data):
            flash('Невірний поточний пароль', 'error')
            return redirect(url_for('auth.profile'))
        
        current_user.set_password(password_form.new_password.data)
        db.session.commit()
        log_action("Зміна паролю", f"user_id: {current_user.id}")
        flash('Пароль успішно змінено!', 'success')
        return redirect(url_for('auth.profile'))
            
    if request.method == 'POST':
        # Якщо будь-яка з форм має помилки
        if edit_form.errors or password_form.errors:
            log_action("Помилка валідації у профілі", f"edit_errors: {edit_form.errors}, pass_errors: {password_form.errors}", level='warning')
    
    return render_template('profile.html', edit_form=edit_form, password_form=password_form)
