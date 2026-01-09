import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Trade {
  id: string;
  symbol: string;
  position_type: string;
  entry_price: number;
  exit_price: number;
  lot_size: number;
  risk_percentage: number;
  profit_loss: number;
  strategy: string;
  comments: string;
  image: string;
  trade_date: string;
  created_at: string;
}

export default function TradeDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [trade, setTrade] = useState<Trade | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchTrade();
    }
  }, [id]);

  const fetchTrade = async () => {
    try {
      const response = await fetch(
        `${EXPO_PUBLIC_BACKEND_URL}/api/trades/${id}`
      );
      const data = await response.json();
      setTrade(data);
    } catch (error) {
      console.error('Error fetching trade:', error);
      Alert.alert('Error', 'Failed to fetch trade details');
    } finally {
      setLoading(false);
    }
  };

  const deleteTrade = async () => {
    Alert.alert(
      'Delete Trade',
      'Are you sure you want to delete this trade?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/trades/${id}`, {
                method: 'DELETE',
              });
              router.back();
            } catch (error) {
              console.error('Error deleting trade:', error);
              Alert.alert('Error', 'Failed to delete trade');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  if (!trade) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Trade not found</Text>
      </View>
    );
  }

  const isProfitable = trade.profit_loss > 0;
  const tradeDate = new Date(trade.trade_date).toLocaleDateString();
  const priceDiff = trade.exit_price - trade.entry_price;
  const priceDiffPercent =
    ((priceDiff / trade.entry_price) * 100).toFixed(2);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trade Details</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => router.push(`/edit-trade?id=${id}`)}
          >
            <Ionicons name="pencil" size={24} color="#4CAF50" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteButton} onPress={deleteTrade}>
            <Ionicons name="trash-outline" size={24} color="#ff4444" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Symbol and Position */}
      <View style={styles.mainCard}>
        <View style={styles.symbolRow}>
          <Text style={styles.symbol}>{trade.symbol}</Text>
          <View
            style={[
              styles.positionBadge,
              trade.position_type === 'Long'
                ? styles.longBadge
                : styles.shortBadge,
            ]}
          >
            <Text style={styles.positionText}>{trade.position_type}</Text>
          </View>
        </View>

        {/* Profit/Loss */}
        <Text
          style={[
            styles.profitLoss,
            isProfitable ? styles.profitPositive : styles.profitNegative,
          ]}
        >
          {isProfitable ? '+' : ''}${trade.profit_loss.toFixed(2)}
        </Text>
        <Text style={styles.date}>{tradeDate}</Text>
      </View>

      {/* Price Details */}
      <View style={styles.detailCard}>
        <Text style={styles.sectionTitle}>Price Details</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Entry Price</Text>
          <Text style={styles.detailValue}>${trade.entry_price}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Exit Price</Text>
          <Text style={styles.detailValue}>${trade.exit_price}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Price Movement</Text>
          <Text
            style={[
              styles.detailValue,
              priceDiff > 0 ? styles.profitPositive : styles.profitNegative,
            ]}
          >
            {priceDiff > 0 ? '+' : ''}${Math.abs(priceDiff).toFixed(2)} (
            {priceDiff > 0 ? '+' : ''}
            {priceDiffPercent}%)
          </Text>
        </View>
      </View>

      {/* Trade Details */}
      <View style={styles.detailCard}>
        <Text style={styles.sectionTitle}>Trade Details</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Lot Size</Text>
          <Text style={styles.detailValue}>{trade.lot_size}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Risk Percentage</Text>
          <Text style={styles.detailValue}>{trade.risk_percentage}%</Text>
        </View>
        {trade.strategy && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Strategy</Text>
            <Text style={styles.detailValue}>{trade.strategy}</Text>
          </View>
        )}
      </View>

      {/* Comments */}
      {trade.comments && (
        <View style={styles.detailCard}>
          <Text style={styles.sectionTitle}>Comments</Text>
          <Text style={styles.commentsText}>{trade.comments}</Text>
        </View>
      )}

      {/* Screenshot */}
      {trade.image && (
        <View style={styles.detailCard}>
          <Text style={styles.sectionTitle}>Screenshot</Text>
          <Image source={{ uri: trade.image }} style={styles.tradeImage} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0c0c',
  },
  content: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0c0c0c',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  mainCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  symbol: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  positionBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  longBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },
  shortBadge: {
    backgroundColor: 'rgba(255, 68, 68, 0.2)',
  },
  positionText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  profitLoss: {
    fontSize: 40,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  profitPositive: {
    color: '#4CAF50',
  },
  profitNegative: {
    color: '#ff4444',
  },
  date: {
    color: '#888',
    fontSize: 14,
  },
  detailCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailLabel: {
    color: '#888',
    fontSize: 14,
  },
  detailValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  commentsText: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
  },
  tradeImage: {
    width: '100%',
    height: 250,
    borderRadius: 8,
  },
  errorText: {
    color: '#888',
    fontSize: 16,
  },
});
