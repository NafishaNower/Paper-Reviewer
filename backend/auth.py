import os
from datetime import datetime, timedelta
from passlib.context import CryptContext
import jwt

# 1. Configuration for our Tokens
# In a real app, this SECRET_KEY should be hidden in a .env file.
# It acts as the "signature" to prove that the token wasn't faked.
SECRET_KEY = "super-secret-paper-reviewer-key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7 # Token stays valid for 1 week

# 2. Password Hashing Setup
# This sets up 'bcrypt', the industry standard for securing passwords.
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Helper function to check if the typed password matches the saved encrypted password
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

# Helper function to turn a plain text password into an encrypted hash
def get_password_hash(password):
    return pwd_context.hash(password)

# 3. Token Creation
# This function creates the JWT (JSON Web Token). 
# Think of this token as a digital wristband given to the user after they log in.
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    # We add an expiration date to the token so it doesn't last forever
    to_encode.update({"exp": expire})
    
    # We "sign" the token using our secret key
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt
