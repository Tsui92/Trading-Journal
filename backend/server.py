from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
from bson import ObjectId


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Helper function to convert ObjectId to string
def trade_helper(trade) -> dict:
    return {
        "id": str(trade["_id"]),
        "symbol": trade["symbol"],
        "position_type": trade["position_type"],
        "entry_price": trade["entry_price"],
        "exit_price": trade["exit_price"],
        "lot_size": trade["lot_size"],
        "risk_percentage": trade["risk_percentage"],
        "profit_loss": trade["profit_loss"],
        "strategy": trade.get("strategy", ""),
        "comments": trade.get("comments", ""),
        "image": trade.get("image", ""),
        "tags": trade.get("tags", []),
        "playbook_id": trade.get("playbook_id", ""),
        "rating": trade.get("rating", 0),
        "trade_date": trade["trade_date"],
        "created_at": trade["created_at"],
    }


def playbook_helper(playbook) -> dict:
    return {
        "id": str(playbook["_id"]),
        "name": playbook["name"],
        "description": playbook.get("description", ""),
        "entry_rules": playbook.get("entry_rules", ""),
        "exit_rules": playbook.get("exit_rules", ""),
        "risk_management": playbook.get("risk_management", ""),
        "notes": playbook.get("notes", ""),
        "created_at": playbook["created_at"],
    }


# Define Models
class TradeCreate(BaseModel):
    symbol: str
    position_type: str  # "Long" or "Short"
    entry_price: float
    exit_price: float
    lot_size: float
    risk_percentage: float
    profit_loss: float
    strategy: Optional[str] = ""
    comments: Optional[str] = ""
    image: Optional[str] = ""  # base64 encoded image
    tags: Optional[List[str]] = []
    playbook_id: Optional[str] = ""
    rating: Optional[int] = 0  # 0-5 stars
    trade_date: datetime


class TradeUpdate(BaseModel):
    symbol: Optional[str] = None
    position_type: Optional[str] = None
    entry_price: Optional[float] = None
    exit_price: Optional[float] = None
    lot_size: Optional[float] = None
    risk_percentage: Optional[float] = None
    profit_loss: Optional[float] = None
    strategy: Optional[str] = None
    comments: Optional[str] = None
    image: Optional[str] = None
    tags: Optional[List[str]] = None
    playbook_id: Optional[str] = None
    rating: Optional[int] = None
    trade_date: Optional[datetime] = None


class Trade(BaseModel):
    id: str
    symbol: str
    position_type: str
    entry_price: float
    exit_price: float
    lot_size: float
    risk_percentage: float
    profit_loss: float
    strategy: str
    comments: str
    image: str
    tags: List[str]
    playbook_id: str
    rating: int
    trade_date: datetime
    created_at: datetime


class PlaybookCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    entry_rules: Optional[str] = ""
    exit_rules: Optional[str] = ""
    risk_management: Optional[str] = ""
    notes: Optional[str] = ""


class PlaybookUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    entry_rules: Optional[str] = None
    exit_rules: Optional[str] = None
    risk_management: Optional[str] = None
    notes: Optional[str] = None


class Playbook(BaseModel):
    id: str
    name: str
    description: str
    entry_rules: str
    exit_rules: str
    risk_management: str
    notes: str
    created_at: datetime


class AnalyticsResponse(BaseModel):
    total_trades: int
    winning_trades: int
    losing_trades: int
    win_rate: float
    total_profit_loss: float
    average_profit: float
    average_loss: float
    best_trade: float
    worst_trade: float
    performance_by_symbol: Dict[str, Any]
    performance_by_position: Dict[str, Any]
    average_risk_percentage: float
    total_lots_traded: float


# Trade endpoints
@api_router.post("/trades", response_model=Trade)
async def create_trade(trade: TradeCreate):
    trade_dict = trade.dict()
    trade_dict["created_at"] = datetime.utcnow()
    
    result = await db.trades.insert_one(trade_dict)
    created_trade = await db.trades.find_one({"_id": result.inserted_id})
    
    return trade_helper(created_trade)


@api_router.get("/trades", response_model=List[Trade])
async def get_trades(symbol: Optional[str] = None, position_type: Optional[str] = None):
    query = {}
    if symbol:
        query["symbol"] = symbol
    if position_type:
        query["position_type"] = position_type
    
    trades = await db.trades.find(query).sort("trade_date", -1).to_list(1000)
    return [trade_helper(trade) for trade in trades]


@api_router.get("/trades/{trade_id}", response_model=Trade)
async def get_trade(trade_id: str):
    try:
        trade = await db.trades.find_one({"_id": ObjectId(trade_id)})
        if not trade:
            raise HTTPException(status_code=404, detail="Trade not found")
        return trade_helper(trade)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.put("/trades/{trade_id}", response_model=Trade)
async def update_trade(trade_id: str, trade_update: TradeUpdate):
    try:
        update_data = {k: v for k, v in trade_update.dict().items() if v is not None}
        
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        result = await db.trades.update_one(
            {"_id": ObjectId(trade_id)},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Trade not found")
        
        updated_trade = await db.trades.find_one({"_id": ObjectId(trade_id)})
        return trade_helper(updated_trade)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.delete("/trades/{trade_id}")
async def delete_trade(trade_id: str):
    try:
        result = await db.trades.delete_one({"_id": ObjectId(trade_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Trade not found")
        return {"message": "Trade deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.get("/analytics", response_model=AnalyticsResponse)
async def get_analytics(period: Optional[str] = None):
    # Calculate date filter based on period
    
    query = {}
    if period:
        now = datetime.utcnow()
        if period == "week":
            start_date = now - timedelta(days=7)
        elif period == "month":
            start_date = now - timedelta(days=30)
        elif period == "year":
            start_date = now - timedelta(days=365)
        else:
            start_date = None
        
        if start_date:
            query["trade_date"] = {"$gte": start_date}
    
    trades = await db.trades.find(query).to_list(1000)
    
    if not trades:
        return AnalyticsResponse(
            total_trades=0,
            winning_trades=0,
            losing_trades=0,
            win_rate=0.0,
            total_profit_loss=0.0,
            average_profit=0.0,
            average_loss=0.0,
            best_trade=0.0,
            worst_trade=0.0,
            performance_by_symbol={},
            performance_by_position={},
            average_risk_percentage=0.0,
            total_lots_traded=0.0,
        )
    
    total_trades = len(trades)
    winning_trades = [t for t in trades if t["profit_loss"] > 0]
    losing_trades = [t for t in trades if t["profit_loss"] < 0]
    
    winning_count = len(winning_trades)
    losing_count = len(losing_trades)
    win_rate = (winning_count / total_trades * 100) if total_trades > 0 else 0.0
    
    total_profit_loss = sum(t["profit_loss"] for t in trades)
    average_profit = sum(t["profit_loss"] for t in winning_trades) / winning_count if winning_count > 0 else 0.0
    average_loss = sum(t["profit_loss"] for t in losing_trades) / losing_count if losing_count > 0 else 0.0
    
    best_trade = max((t["profit_loss"] for t in trades), default=0.0)
    worst_trade = min((t["profit_loss"] for t in trades), default=0.0)
    
    # Performance by symbol
    symbol_stats = {}
    for trade in trades:
        symbol = trade["symbol"]
        if symbol not in symbol_stats:
            symbol_stats[symbol] = {"trades": 0, "profit_loss": 0.0, "wins": 0}
        symbol_stats[symbol]["trades"] += 1
        symbol_stats[symbol]["profit_loss"] += trade["profit_loss"]
        if trade["profit_loss"] > 0:
            symbol_stats[symbol]["wins"] += 1
    
    for symbol in symbol_stats:
        symbol_stats[symbol]["win_rate"] = (
            symbol_stats[symbol]["wins"] / symbol_stats[symbol]["trades"] * 100
        )
    
    # Performance by position type
    position_stats = {}
    for trade in trades:
        pos_type = trade["position_type"]
        if pos_type not in position_stats:
            position_stats[pos_type] = {"trades": 0, "profit_loss": 0.0, "wins": 0}
        position_stats[pos_type]["trades"] += 1
        position_stats[pos_type]["profit_loss"] += trade["profit_loss"]
        if trade["profit_loss"] > 0:
            position_stats[pos_type]["wins"] += 1
    
    for pos_type in position_stats:
        position_stats[pos_type]["win_rate"] = (
            position_stats[pos_type]["wins"] / position_stats[pos_type]["trades"] * 100
        )
    
    average_risk = sum(t["risk_percentage"] for t in trades) / total_trades
    total_lots = sum(t["lot_size"] for t in trades)
    
    return AnalyticsResponse(
        total_trades=total_trades,
        winning_trades=winning_count,
        losing_trades=losing_count,
        win_rate=win_rate,
        total_profit_loss=total_profit_loss,
        average_profit=average_profit,
        average_loss=average_loss,
        best_trade=best_trade,
        worst_trade=worst_trade,
        performance_by_symbol=symbol_stats,
        performance_by_position=position_stats,
        average_risk_percentage=average_risk,
        total_lots_traded=total_lots,
    )


@api_router.get("/")
async def root():
    return {"message": "Trading Journal API"}


# Playbook endpoints
@api_router.post("/playbooks", response_model=Playbook)
async def create_playbook(playbook: PlaybookCreate):
    playbook_dict = playbook.dict()
    playbook_dict["created_at"] = datetime.utcnow()
    
    result = await db.playbooks.insert_one(playbook_dict)
    created_playbook = await db.playbooks.find_one({"_id": result.inserted_id})
    
    return playbook_helper(created_playbook)


@api_router.get("/playbooks", response_model=List[Playbook])
async def get_playbooks():
    playbooks = await db.playbooks.find().sort("created_at", -1).to_list(1000)
    return [playbook_helper(playbook) for playbook in playbooks]


@api_router.get("/playbooks/{playbook_id}", response_model=Playbook)
async def get_playbook(playbook_id: str):
    try:
        playbook = await db.playbooks.find_one({"_id": ObjectId(playbook_id)})
        if not playbook:
            raise HTTPException(status_code=404, detail="Playbook not found")
        return playbook_helper(playbook)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.put("/playbooks/{playbook_id}", response_model=Playbook)
async def update_playbook(playbook_id: str, playbook_update: PlaybookUpdate):
    try:
        update_data = {k: v for k, v in playbook_update.dict().items() if v is not None}
        
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        result = await db.playbooks.update_one(
            {"_id": ObjectId(playbook_id)},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Playbook not found")
        
        updated_playbook = await db.playbooks.find_one({"_id": ObjectId(playbook_id)})
        return playbook_helper(updated_playbook)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.delete("/playbooks/{playbook_id}")
async def delete_playbook(playbook_id: str):
    try:
        result = await db.playbooks.delete_one({"_id": ObjectId(playbook_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Playbook not found")
        return {"message": "Playbook deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@api_router.get("/playbooks/{playbook_id}/stats")
async def get_playbook_stats(playbook_id: str):
    try:
        trades = await db.trades.find({"playbook_id": playbook_id}).to_list(1000)
        
        if not trades:
            return {
                "total_trades": 0,
                "winning_trades": 0,
                "losing_trades": 0,
                "win_rate": 0.0,
                "total_profit_loss": 0.0,
                "average_profit": 0.0,
                "average_loss": 0.0,
            }
        
        total_trades = len(trades)
        winning_trades = [t for t in trades if t["profit_loss"] > 0]
        losing_trades = [t for t in trades if t["profit_loss"] < 0]
        
        winning_count = len(winning_trades)
        losing_count = len(losing_trades)
        win_rate = (winning_count / total_trades * 100) if total_trades > 0 else 0.0
        
        total_profit_loss = sum(t["profit_loss"] for t in trades)
        average_profit = sum(t["profit_loss"] for t in winning_trades) / winning_count if winning_count > 0 else 0.0
        average_loss = sum(t["profit_loss"] for t in losing_trades) / losing_count if losing_count > 0 else 0.0
        
        return {
            "total_trades": total_trades,
            "winning_trades": winning_count,
            "losing_trades": losing_count,
            "win_rate": win_rate,
            "total_profit_loss": total_profit_loss,
            "average_profit": average_profit,
            "average_loss": average_loss,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# Get available tags
@api_router.get("/tags")
async def get_tags():
    # Return predefined tags organized by category
    return {
        "mistakes": [
            "FOMO",
            "Overtrading",
            "Revenge Trading",
            "Early Exit",
            "Late Entry",
            "Poor Risk Management",
            "Ignored Stop Loss",
            "Emotional Decision",
        ],
        "setups": [
            "Breakout",
            "Support Bounce",
            "Resistance Rejection",
            "Trend Following",
            "Range Trading",
            "Pullback Entry",
            "Chart Pattern",
            "Supply/Demand",
        ],
        "conditions": [
            "Trending Market",
            "Ranging Market",
            "High Volatility",
            "Low Volatility",
            "News Event",
            "Market Open",
            "Market Close",
            "After Hours",
        ],
        "emotional": [
            "Confident",
            "Anxious",
            "Disciplined",
            "Impulsive",
            "Patient",
            "Frustrated",
            "Calm",
            "Stressed",
        ],
    }


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
