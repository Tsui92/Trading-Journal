import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  TextInput,
  Share,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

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
  tags: string[];
  playbook_id: string;
  trade_date: string;
  created_at: string;
}

export default function TradesScreen() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<any>({});
  const router = useRouter();

  const fetchTrades = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/trades`);
      const data = await response.json();
      setTrades(data);
    } catch (error) {
      console.error('Error fetching trades:', error);
      Alert.alert('Error', 'Failed to fetch trades');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchTags = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/tags`);
      const data = await response.json();
      setAvailableTags(data);
    } catch (error) {
      console.error('Error fetching tags:', error);
    }
  };

  useEffect(() => {
    fetchTrades();
    fetchTags();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTrades();
  }, []);

  const deleteTrade = async (id: string) => {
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
              fetchTrades();
            } catch (error) {
              console.error('Error deleting trade:', error);
              Alert.alert('Error', 'Failed to delete trade');
            }
          },
        },
      ]
    );
  };

  const exportToCSV = async () => {
    if (trades.length === 0) {
      Alert.alert('No Data', 'There are no trades to export');
      return;
    }

    try {
      // Create CSV header
      const headers = [
        'Date',
        'Symbol',
        'Position',
        'Entry Price',
        'Exit Price',
        'Lot Size',
        'Risk %',
        'Profit/Loss',
        'Strategy',
        'Comments',
      ];

      // Create CSV rows
      const rows = trades.map((trade) => [
        new Date(trade.trade_date).toLocaleDateString(),
        trade.symbol,
        trade.position_type,
        trade.entry_price.toString(),
        trade.exit_price.toString(),
        trade.lot_size.toString(),
        trade.risk_percentage.toString(),
        trade.profit_loss.toString(),
        `"${trade.strategy || ''}"`,
        `"${trade.comments || ''}"`,
      ]);

      // Combine headers and rows
      const csvContent = [
        headers.join(','),
        ...rows.map((row) => row.join(',')),
      ].join('\n');

      // Create filename with current date
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `trading-journal-${dateStr}.csv`;
      const fileUri = `${FileSystem.documentDirectory}${filename}`;

      // Write file
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Trading Journal',
        });
      } else {
        Alert.alert(
          'Success',
          `Trades exported to ${filename}`,
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error exporting trades:', error);
      Alert.alert('Error', 'Failed to export trades');
    }
  };

  const filteredTrades = trades.filter((trade) => {
    const matchesSearch =
      trade.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trade.position_type.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTags =
      selectedFilterTags.length === 0 ||
      selectedFilterTags.some(filterTag => trade.tags?.includes(filterTag));
    
    return matchesSearch && matchesTags;
  });

  const renderTrade = ({ item }: { item: Trade }) => {
    const isProfitable = item.profit_loss > 0;
    const tradeDate = new Date(item.trade_date).toLocaleDateString();

    return (
      <TouchableOpacity
        style={styles.tradeCard}
        onPress={() => router.push(`/trade-detail?id=${item.id}`)}
      >
        <View style={styles.tradeHeader}>
          <View style={styles.symbolContainer}>
            <Text style={styles.symbol}>{item.symbol}</Text>
            <View
              style={[
                styles.positionBadge,
                item.position_type === 'Long'
                  ? styles.longBadge
                  : styles.shortBadge,
              ]}
            >
              <Text style={styles.positionText}>{item.position_type}</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => deleteTrade(item.id)}
            style={styles.deleteButton}
          >
            <Ionicons name="trash-outline" size={20} color="#ff4444" />
          </TouchableOpacity>
        </View>

        <View style={styles.tradeDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Entry:</Text>
            <Text style={styles.detailValue}>${item.entry_price}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Exit:</Text>
            <Text style={styles.detailValue}>${item.exit_price}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Lot Size:</Text>
            <Text style={styles.detailValue}>{item.lot_size}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Risk:</Text>
            <Text style={styles.detailValue}>{item.risk_percentage}%</Text>
          </View>
        </View>

        <View style={styles.profitContainer}>
          <Text
            style={[
              styles.profitText,
              isProfitable ? styles.profitPositive : styles.profitNegative,
            ]}
          >
            {isProfitable ? '+' : ''}${item.profit_loss.toFixed(2)}
          </Text>
          <Text style={styles.dateText}>{tradeDate}</Text>
        </View>

        {item.strategy && (
          <Text style={styles.strategyText}>Strategy: {item.strategy}</Text>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Trades</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}
          >
            <Ionicons name="filter" size={20} color={selectedFilterTags.length > 0 ? "#4CAF50" : "#888"} />
            {selectedFilterTags.length > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{selectedFilterTags.length}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.exportButton}
            onPress={exportToCSV}
          >
            <Ionicons name="download-outline" size={24} color="#4CAF50" />
            <Text style={styles.exportButtonText}>Export</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter by Tags</Text>
              <View style={styles.modalActions}>
                {selectedFilterTags.length > 0 && (
                  <TouchableOpacity onPress={() => setSelectedFilterTags([])}>
                    <Text style={styles.clearText}>Clear</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                  <Ionicons name="close" size={28} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
            <ScrollView style={styles.modalScrollView}>
              {Object.entries(availableTags).map(([category, tags]) => (
                <View key={category}>
                  <Text style={styles.categoryTitle}>{category.toUpperCase()}</Text>
                  {(tags as string[]).map((tag) => (
                    <TouchableOpacity
                      key={tag}
                      style={styles.tagOption}
                      onPress={() => {
                        if (selectedFilterTags.includes(tag)) {
                          setSelectedFilterTags(selectedFilterTags.filter(t => t !== tag));
                        } else {
                          setSelectedFilterTags([...selectedFilterTags, tag]);
                        }
                      }}
                    >
                      <Text style={styles.tagOptionText}>{tag}</Text>
                      {selectedFilterTags.includes(tag) && (
                        <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#888" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by symbol or type..."
          placeholderTextColor="#666"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {filteredTrades.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={64} color="#444" />
          <Text style={styles.emptyText}>
            {searchQuery ? 'No trades found' : 'No trades yet'}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? 'Try a different search'
              : 'Add your first trade to get started'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredTrades}
          renderItem={renderTrade}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#4CAF50"
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0c0c',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0c0c0c',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
    gap: 4,
  },
  exportButtonText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 12,
  },
  listContent: {
    padding: 16,
  },
  tradeCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  tradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  symbolContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  symbol: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginRight: 8,
  },
  positionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  longBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },
  shortBadge: {
    backgroundColor: 'rgba(255, 68, 68, 0.2)',
  },
  positionText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  deleteButton: {
    padding: 8,
  },
  tradeDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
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
  profitContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  profitText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  profitPositive: {
    color: '#4CAF50',
  },
  profitNegative: {
    color: '#ff4444',
  },
  dateText: {
    color: '#888',
    fontSize: 12,
  },
  strategyText: {
    color: '#888',
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterButton: {
    padding: 8,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  clearText: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: '600',
  },
  modalScrollView: {
    maxHeight: 400,
  },
  categoryTitle: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: 'bold',
    padding: 12,
    paddingLeft: 20,
    backgroundColor: '#0c0c0c',
  },
  tagOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  tagOptionText: {
    color: '#fff',
    fontSize: 16,
  },
});
