from functools import wraps
from flask import session, redirect, url_for, flash, request
import re
from datetime import datetime, timedelta

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'admin_id' not in session:
            flash('Please log in to access this page', 'error')
            return redirect(url_for('admin_login', next=request.url))
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'admin_id' not in session:
            flash('Please log in to access this page', 'error')
            return redirect(url_for('admin_login', next=request.url))
        if session.get('admin_role') != 'admin':
            flash('Admin access required', 'error')
            return redirect(url_for('admin_dashboard'))
        return f(*args, **kwargs)
    return decorated_function

def validate_email(email):
    pattern = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
    return re.match(pattern, email) is not None

def validate_phone(phone):
    pattern = r'^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$'
    return re.match(pattern, phone) is not None

def validate_date_not_past(date_str):
    try:
        selected = datetime.strptime(date_str, '%Y-%m-%d').date()
        today = datetime.now().date()
        return selected >= today
    except ValueError:
        return False

def format_price(price):
    return f"₹{price:,.0f}"

def format_date(date_obj):
    if isinstance(date_obj, str):
        date_obj = datetime.strptime(date_obj, '%Y-%m-%d').date()
    return date_obj.strftime('%d %b %Y')

def format_datetime(dt_obj):
    if isinstance(dt_obj, str):
        dt_obj = datetime.strptime(dt_obj, '%Y-%m-%d %H:%M:%S')
    return dt_obj.strftime('%d %b %Y %I:%M %p')

def get_time_slots():
    return [
        '09:00', '10:00', '11:00', '12:00',
        '14:00', '15:00', '16:00', '17:00', '18:00'
    ]

def get_bike_categories():
    return ['classic', 'bullet', 'hunter', 'meteor', 'scram', 'continental']

def sanitize_input(text):
    if not text:
        return ''
    return re.sub(r'[<>"\']', '', text.strip())

def paginate_query(query, page=1, per_page=20):
    offset = (page - 1) * per_page
    return f"{query} LIMIT {per_page} OFFSET {offset}"

def build_pagination_url(base_url, page, params=None):
    if params is None:
        params = {}
    params['page'] = page
    query_string = '&'.join([f"{k}={v}" for k, v in params.items() if v])
    return f"{base_url}?{query_string}"

class FormValidator:
    def __init__(self):
        self.errors = {}
        self.data = {}

    def add_field(self, name, value, rules=None):
        self.data[name] = value
        if rules:
            for rule in rules:
                error = rule(value)
                if error:
                    self.errors[name] = error
                    break
        return self

    def required(self, value):
        if not value or not value.strip():
            return 'This field is required'
        return None

    def email(self, value):
        if not validate_email(value):
            return 'Enter a valid email address'
        return None

    def phone(self, value):
        if value and not validate_phone(value):
            return 'Enter a valid phone number'
        return None

    def min_length(self, min_len):
        return lambda v: f'Minimum {min_len} characters required' if len(v.strip()) < min_len else None

    def max_length(self, max_len):
        return lambda v: f'Maximum {max_len} characters allowed' if len(v.strip()) > max_len else None

    def is_valid(self):
        return len(self.errors) == 0

    def get_errors(self):
        return self.errors

    def get_data(self):
        return self.data