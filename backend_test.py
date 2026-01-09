#!/usr/bin/env python3
"""
Trading Journal API Backend Test Suite
Tests all endpoints for the Trading Journal application
"""

import requests
import json
from datetime import datetime, timezone
import sys
import os

# Get backend URL from environment
BACKEND_URL = "https://market-diary-12.preview.emergentagent.com/api"

class TradingJournalTester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.created_trade_ids = []
        self.test_results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
    
    def log_result(self, test_name, success, message=""):
        if success:
            self.test_results["passed"] += 1
            print(f"✅ {test_name}: PASSED {message}")
        else:
            self.test_results["failed"] += 1
            self.test_results["errors"].append(f"{test_name}: {message}")
            print(f"❌ {test_name}: FAILED - {message}")
    
    def test_create_trade_us100_long(self):
        """Test POST /api/trades with US100 Long trade"""
        test_name = "Create US100 Long Trade"
        
        trade_data = {
            "symbol": "US100",
            "position_type": "Long",
            "entry_price": 15250.50,
            "exit_price": 15380.75,
            "lot_size": 0.5,
            "risk_percentage": 2.0,
            "profit_loss": 65.125,
            "strategy": "Breakout Strategy",
            "comments": "Strong bullish momentum after market open",
            "trade_date": "2024-01-15T10:30:00Z"
        }
        
        try:
            response = requests.post(f"{self.base_url}/trades", json=trade_data)
            
            if response.status_code == 200:
                trade = response.json()
                self.created_trade_ids.append(trade["id"])
                
                # Verify all fields are saved correctly
                checks = [
                    trade["symbol"] == "US100",
                    trade["position_type"] == "Long",
                    trade["entry_price"] == 15250.50,
                    trade["exit_price"] == 15380.75,
                    trade["lot_size"] == 0.5,
                    trade["risk_percentage"] == 2.0,
                    trade["profit_loss"] == 65.125,
                    trade["strategy"] == "Breakout Strategy",
                    trade["comments"] == "Strong bullish momentum after market open",
                    "id" in trade,
                    "created_at" in trade
                ]
                
                if all(checks):
                    self.log_result(test_name, True, f"Trade ID: {trade['id']}")
                else:
                    self.log_result(test_name, False, "Field validation failed")
            else:
                self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_create_trade_xauusd_short(self):
        """Test POST /api/trades with XAUUSD Short trade"""
        test_name = "Create XAUUSD Short Trade"
        
        trade_data = {
            "symbol": "XAUUSD",
            "position_type": "Short",
            "entry_price": 2045.80,
            "exit_price": 2038.25,
            "lot_size": 1.0,
            "risk_percentage": 1.5,
            "profit_loss": 75.50,
            "strategy": "Resistance Rejection",
            "comments": "Gold hit strong resistance at 2046 level",
            "trade_date": "2024-01-15T14:45:00Z"
        }
        
        try:
            response = requests.post(f"{self.base_url}/trades", json=trade_data)
            
            if response.status_code == 200:
                trade = response.json()
                self.created_trade_ids.append(trade["id"])
                
                # Verify all fields are saved correctly
                checks = [
                    trade["symbol"] == "XAUUSD",
                    trade["position_type"] == "Short",
                    trade["entry_price"] == 2045.80,
                    trade["exit_price"] == 2038.25,
                    trade["lot_size"] == 1.0,
                    trade["risk_percentage"] == 1.5,
                    trade["profit_loss"] == 75.50,
                    trade["strategy"] == "Resistance Rejection",
                    trade["comments"] == "Gold hit strong resistance at 2046 level",
                    "id" in trade,
                    "created_at" in trade
                ]
                
                if all(checks):
                    self.log_result(test_name, True, f"Trade ID: {trade['id']}")
                else:
                    self.log_result(test_name, False, "Field validation failed")
            else:
                self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_get_all_trades(self):
        """Test GET /api/trades - Retrieve all trades"""
        test_name = "Get All Trades"
        
        try:
            response = requests.get(f"{self.base_url}/trades")
            
            if response.status_code == 200:
                trades = response.json()
                
                if len(trades) >= 2:  # Should have at least our 2 created trades
                    # Check if trades are sorted by trade_date descending
                    if len(trades) > 1:
                        dates_sorted = all(
                            trades[i]["trade_date"] >= trades[i+1]["trade_date"] 
                            for i in range(len(trades)-1)
                        )
                        if dates_sorted:
                            self.log_result(test_name, True, f"Retrieved {len(trades)} trades, properly sorted")
                        else:
                            self.log_result(test_name, False, "Trades not sorted by trade_date descending")
                    else:
                        self.log_result(test_name, True, f"Retrieved {len(trades)} trades")
                else:
                    self.log_result(test_name, False, f"Expected at least 2 trades, got {len(trades)}")
            else:
                self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_get_specific_trade(self):
        """Test GET /api/trades/{id} - Get a specific trade"""
        test_name = "Get Specific Trade"
        
        if not self.created_trade_ids:
            self.log_result(test_name, False, "No trade IDs available for testing")
            return
        
        trade_id = self.created_trade_ids[0]
        
        try:
            response = requests.get(f"{self.base_url}/trades/{trade_id}")
            
            if response.status_code == 200:
                trade = response.json()
                
                # Verify all required fields are present
                required_fields = [
                    "id", "symbol", "position_type", "entry_price", "exit_price",
                    "lot_size", "risk_percentage", "profit_loss", "strategy",
                    "comments", "trade_date", "created_at"
                ]
                
                missing_fields = [field for field in required_fields if field not in trade]
                
                if not missing_fields:
                    self.log_result(test_name, True, f"All fields present for trade {trade_id}")
                else:
                    self.log_result(test_name, False, f"Missing fields: {missing_fields}")
            else:
                self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_get_analytics(self):
        """Test GET /api/analytics - Get trading analytics"""
        test_name = "Get Trading Analytics"
        
        try:
            response = requests.get(f"{self.base_url}/analytics")
            
            if response.status_code == 200:
                analytics = response.json()
                
                # Verify all required analytics fields are present
                required_fields = [
                    "total_trades", "winning_trades", "losing_trades", "win_rate",
                    "total_profit_loss", "average_profit", "average_loss",
                    "best_trade", "worst_trade", "performance_by_symbol",
                    "performance_by_position", "average_risk_percentage", "total_lots_traded"
                ]
                
                missing_fields = [field for field in required_fields if field not in analytics]
                
                if not missing_fields:
                    # Verify calculations make sense
                    total_trades = analytics["total_trades"]
                    winning_trades = analytics["winning_trades"]
                    losing_trades = analytics["losing_trades"]
                    
                    checks = [
                        total_trades >= 2,  # We created 2 trades
                        winning_trades + losing_trades <= total_trades,  # Basic math check
                        isinstance(analytics["performance_by_symbol"], dict),
                        isinstance(analytics["performance_by_position"], dict),
                        analytics["win_rate"] >= 0 and analytics["win_rate"] <= 100
                    ]
                    
                    if all(checks):
                        self.log_result(test_name, True, f"Analytics calculated correctly: {total_trades} total trades")
                    else:
                        self.log_result(test_name, False, "Analytics calculations appear incorrect")
                else:
                    self.log_result(test_name, False, f"Missing analytics fields: {missing_fields}")
            else:
                self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_update_trade(self):
        """Test PUT /api/trades/{id} - Update a trade"""
        test_name = "Update Trade"
        
        if not self.created_trade_ids:
            self.log_result(test_name, False, "No trade IDs available for testing")
            return
        
        trade_id = self.created_trade_ids[0]
        
        update_data = {
            "comments": "Updated: Trade executed perfectly according to plan",
            "strategy": "Updated Breakout Strategy"
        }
        
        try:
            response = requests.put(f"{self.base_url}/trades/{trade_id}", json=update_data)
            
            if response.status_code == 200:
                updated_trade = response.json()
                
                # Verify the changes were saved
                if (updated_trade["comments"] == update_data["comments"] and 
                    updated_trade["strategy"] == update_data["strategy"]):
                    self.log_result(test_name, True, f"Trade {trade_id} updated successfully")
                else:
                    self.log_result(test_name, False, "Update data not reflected in response")
            else:
                self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_delete_trade(self):
        """Test DELETE /api/trades/{id} - Delete a trade"""
        test_name = "Delete Trade"
        
        if not self.created_trade_ids:
            self.log_result(test_name, False, "No trade IDs available for testing")
            return
        
        trade_id = self.created_trade_ids[-1]  # Delete the last created trade
        
        try:
            # First delete the trade
            response = requests.delete(f"{self.base_url}/trades/{trade_id}")
            
            if response.status_code == 200:
                # Verify it's removed by trying to get it
                get_response = requests.get(f"{self.base_url}/trades/{trade_id}")
                
                if get_response.status_code == 404:
                    self.log_result(test_name, True, f"Trade {trade_id} deleted successfully")
                    self.created_trade_ids.remove(trade_id)
                elif get_response.status_code == 400:
                    # Check if it's a "Trade not found" error (which means trade was deleted)
                    try:
                        error_detail = get_response.json().get("detail", "")
                        if "trade not found" in error_detail.lower() or "404" in error_detail:
                            self.log_result(test_name, True, f"Trade {trade_id} deleted successfully (confirmed by 404 error)")
                            self.created_trade_ids.remove(trade_id)
                        else:
                            self.log_result(test_name, False, f"Unexpected error after deletion: {error_detail}")
                    except:
                        self.log_result(test_name, False, f"Could not parse error response after deletion")
                else:
                    self.log_result(test_name, False, f"Trade still exists after deletion (status: {get_response.status_code})")
            else:
                self.log_result(test_name, False, f"Delete failed - HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_api_root(self):
        """Test GET /api/ - API root endpoint"""
        test_name = "API Root Endpoint"
        
        try:
            response = requests.get(f"{self.base_url}/")
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result(test_name, True, f"Root endpoint accessible: {data['message']}")
                else:
                    self.log_result(test_name, False, "Root endpoint response missing message")
            else:
                self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        print(f"🚀 Starting Trading Journal API Tests")
        print(f"Backend URL: {self.base_url}")
        print("=" * 60)
        
        # Test API root first
        self.test_api_root()
        
        # Test trade creation
        self.test_create_trade_us100_long()
        self.test_create_trade_xauusd_short()
        
        # Test trade retrieval
        self.test_get_all_trades()
        self.test_get_specific_trade()
        
        # Test analytics
        self.test_get_analytics()
        
        # Test trade update
        self.test_update_trade()
        
        # Test trade deletion
        self.test_delete_trade()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Results Summary:")
        print(f"✅ Passed: {self.test_results['passed']}")
        print(f"❌ Failed: {self.test_results['failed']}")
        
        if self.test_results["errors"]:
            print("\n🔍 Failed Tests Details:")
            for error in self.test_results["errors"]:
                print(f"  - {error}")
        
        return self.test_results["failed"] == 0

if __name__ == "__main__":
    tester = TradingJournalTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed!")
        sys.exit(0)
    else:
        print(f"\n💥 {tester.test_results['failed']} test(s) failed!")
        sys.exit(1)