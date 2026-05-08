import sys
import os

# Додаємо поточну директорію до шляху
sys.path.append(os.getcwd())

try:
    from app import app
    from models import db, User
except ImportError:
    print("Помилка: Не вдалося знайти 'app' або 'models'. Запустіть скрипт із кореневої папки проекту.")
    sys.exit(1)

with app.app_context():
    users = User.query.all()
    print(f"Перевірка {len(users)} користувачів...")
    count = 0
    for user in users:
        original = user.username
        stripped = original.strip()
        if original != stripped:
            print(f"Очищення: |{original}| -> |{stripped}|")
            user.username = stripped
            count += 1
    
    if count > 0:
        db.session.commit()
        print(f"Успішно очищено {count} користувачів.")
    else:
        print("Користувачів із зайвими пробілами не знайдено.")
