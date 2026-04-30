import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv(dotenv_path="backend/.env")

async def test_connection():
    uri = os.getenv("MONGO_URI")
    print(f"Connecting to: {uri[:30]}...") # mask for security
    try:
        client = AsyncIOMotorClient(uri, serverSelectionTimeoutMS=5000)
        # Force a call to check connection
        db = client['tour_guardian']
        collections = await db.list_collection_names()
        print("Successfully connected to MongoDB!")
        print(f"Database 'tour_guardian' exists with collections: {collections}")
    except Exception as e:
        print(f"Failed to connect to MongoDB: {e}")

if __name__ == "__main__":
    asyncio.run(test_connection())
