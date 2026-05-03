from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

# TABLE 1: Users
# This stores the user's login information.
class User(Base):
    __tablename__ = "users"

    # Columns
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    # We never save plain text passwords, only secure hashes!
    hashed_password = Column(String)

    # Relationships: This tells SQLAlchemy that one User can own many Papers.
    papers = relationship("Paper", back_populates="owner")

# TABLE 2: Papers
# This stores the list of PDFs a user has uploaded.
class Paper(Base):
    __tablename__ = "papers"

    # Columns
    id = Column(Integer, primary_key=True, index=True)
    paper_id = Column(String, index=True) # The SHA-256 hash (not unique — different users can upload the same file)
    filename = Column(String) # The original name of the PDF
    
    # Foreign Key: This links the paper directly to a specific User's ID.
    user_id = Column(Integer, ForeignKey("users.id"))
    owner = relationship("User", back_populates="papers")

    # Relationships: This tells SQLAlchemy that one Paper can have many Messages.
    messages = relationship("Message", back_populates="paper")

# TABLE 3: Messages (Chat History)
# This stores every single chat message.
class Message(Base):
    __tablename__ = "messages"

    # Columns
    id = Column(Integer, primary_key=True, index=True)
    role = Column(String) # Either 'user' or 'bot'
    content = Column(String) # The actual text of the message
    
    # Foreign Key: This links the message directly to a specific Paper's ID.
    paper_id = Column(Integer, ForeignKey("papers.id"))
    paper = relationship("Paper", back_populates="messages")
