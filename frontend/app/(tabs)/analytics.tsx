import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const screenWidth = Dimensions.get('window').width;

const TIME_PERIODS = [
  { label: 'All Time', value: '' },
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
  { label: 'This Year', value: 'year' },
];

interface AnalyticsData {
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: number;
  total_profit_loss: number;
  average_profit: number;
  average_loss: number;
  best_trade: number;
  worst_trade: number;
  performance_by_symbol: Record<string, any>;
  performance_by_position: Record<string, any>;
  average_risk_percentage: number;
  total_lots_traded: number;
}

export default function AnalyticsScreen() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('');

  useEffect(() => {
    fetchAnalytics();
  }, [selectedPeriod]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const url = selectedPeriod 
        ? `${EXPO_PUBLIC_BACKEND_URL}/api/analytics?period=${selectedPeriod}`
        : `${EXPO_PUBLIC_BACKEND_URL}/api/analytics`;
      const response = await fetch(url);
      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  if (!analytics || analytics.total_trades === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>No data available yet</Text>
        <Text style={styles.emptySubtext}>
          Add some trades to see your analytics
        </Text>
      </View>
    );
  }

  // Prepare chart data
  const symbolData = Object.entries(analytics.performance_by_symbol).map(
    ([symbol, data]: [string, any]) => ({
      value: data.profit_loss,
      label: symbol,
      frontColor: data.profit_loss > 0 ? '#4CAF50' : '#ff4444',
    })
  );

  const positionPieData = Object.entries(analytics.performance_by_position).map(
    ([type, data]: [string, any], index) => ({
      value: data.trades,
      color: index === 0 ? '#4CAF50' : '#ff4444',
      text: `${data.trades}`,
      label: type,
    })
  );

  const winLossPieData = [
    {
      value: analytics.winning_trades,
      color: '#4CAF50',
      text: `${analytics.winning_trades}`,
      label: 'Wins',
    },
    {
      value: analytics.losing_trades,
      color: '#ff4444',
      text: `${analytics.losing_trades}`,
      label: 'Losses',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Trading Analytics</Text>

      {/* Time Period Filter */}
      <View style={styles.periodFilter}>
        {TIME_PERIODS.map((period) => (
          <TouchableOpacity
            key={period.value}
            style={[
              styles.periodButton,
              selectedPeriod === period.value && styles.periodButtonActive,
            ]}
            onPress={() => setSelectedPeriod(period.value)}
          >
            <Text
              style={[
                styles.periodButtonText,
                selectedPeriod === period.value && styles.periodButtonTextActive,
              ]}
            >
              {period.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Overview Stats */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Total Trades</Text>
          <Text style={styles.statValue}>{analytics.total_trades}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Win Rate</Text>
          <Text style={[styles.statValue, styles.successText]}>
            {analytics.win_rate.toFixed(1)}%
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Total P/L</Text>
          <Text
            style={[
              styles.statValue,
              analytics.total_profit_loss > 0
                ? styles.successText
                : styles.errorText,
            ]}
          >
            ${analytics.total_profit_loss.toFixed(2)}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Avg Risk</Text>
          <Text style={styles.statValue}>
            {analytics.average_risk_percentage.toFixed(1)}%
          </Text>
        </View>
      </View>

      {/* Win/Loss Distribution */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Win/Loss Distribution</Text>
        <View style={styles.chartContainer}>
          <PieChart
            data={winLossPieData}
            donut
            radius={80}
            innerRadius={50}
            innerCircleColor="#0c0c0c"
            centerLabelComponent={() => (
              <View style={styles.centerLabel}>
                <Text style={styles.centerLabelValue}>
                  {analytics.winning_trades}
                </Text>
                <Text style={styles.centerLabelText}>Wins</Text>
              </View>
            )}
          />
          <View style={styles.legendContainer}>
            {winLossPieData.map((item, index) => (
              <View key={index} style={styles.legendItem}>
                <View
                  style={[styles.legendColor, { backgroundColor: item.color }]}
                />
                <Text style={styles.legendText}>
                  {item.label}: {item.value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Performance by Symbol */}
      {symbolData.length > 0 && (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>P/L by Symbol</Text>
          <BarChart
            data={symbolData}
            barWidth={40}
            spacing={20}
            roundedTop
            xAxisThickness={0}
            yAxisThickness={0}
            yAxisTextStyle={{ color: '#888' }}
            noOfSections={4}
            maxValue={
              Math.max(...symbolData.map((d) => Math.abs(d.value))) * 1.2
            }
            minValue={
              -Math.max(...symbolData.map((d) => Math.abs(d.value))) * 1.2
            }
            height={200}
            width={screenWidth - 80}
          />
        </View>
      )}

      {/* Position Type Performance */}
      {Object.keys(analytics.performance_by_position).length > 0 && (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Long vs Short</Text>
          <View style={styles.positionStats}>
            {Object.entries(analytics.performance_by_position).map(
              ([type, data]: [string, any]) => (
                <View key={type} style={styles.positionCard}>
                  <Text style={styles.positionType}>{type}</Text>
                  <Text style={styles.positionTrades}>{data.trades} trades</Text>
                  <Text
                    style={[
                      styles.positionPL,
                      data.profit_loss > 0 ? styles.successText : styles.errorText,
                    ]}
                  >
                    ${data.profit_loss.toFixed(2)}
                  </Text>
                  <Text style={styles.positionWinRate}>
                    Win Rate: {data.win_rate.toFixed(1)}%
                  </Text>
                </View>
              )
            )}
          </View>
        </View>
      )}

      {/* Additional Stats */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Trade Statistics</Text>
        <View style={styles.statsRow}>
          <View style={styles.statsItem}>
            <Text style={styles.statsItemLabel}>Best Trade</Text>
            <Text style={[styles.statsItemValue, styles.successText]}>
              ${analytics.best_trade.toFixed(2)}
            </Text>
          </View>
          <View style={styles.statsItem}>
            <Text style={styles.statsItemLabel}>Worst Trade</Text>
            <Text style={[styles.statsItemValue, styles.errorText]}>
              ${analytics.worst_trade.toFixed(2)}
            </Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statsItem}>
            <Text style={styles.statsItemLabel}>Avg Profit</Text>
            <Text style={[styles.statsItemValue, styles.successText]}>
              ${analytics.average_profit.toFixed(2)}
            </Text>
          </View>
          <View style={styles.statsItem}>
            <Text style={styles.statsItemLabel}>Avg Loss</Text>
            <Text style={[styles.statsItemValue, styles.errorText]}>
              ${analytics.average_loss.toFixed(2)}
            </Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statsItem}>
            <Text style={styles.statsItemLabel}>Total Lots</Text>
            <Text style={styles.statsItemValue}>
              {analytics.total_lots_traded.toFixed(2)}
            </Text>
          </View>
        </View>
      </View>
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
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  periodFilter: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  periodButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  periodButtonActive: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderColor: '#4CAF50',
  },
  periodButtonText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500',
  },
  periodButtonTextActive: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptySubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  statLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 8,
  },
  statValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  successText: {
    color: '#4CAF50',
  },
  errorText: {
    color: '#ff4444',
  },
  chartCard: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 20,
  },
  chartTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  centerLabel: {
    alignItems: 'center',
  },
  centerLabelValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  centerLabelText: {
    color: '#888',
    fontSize: 12,
  },
  legendContainer: {
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  legendText: {
    color: '#fff',
    fontSize: 14,
  },
  positionStats: {
    flexDirection: 'row',
    gap: 12,
  },
  positionCard: {
    flex: 1,
    backgroundColor: '#0c0c0c',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  positionType: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  positionTrades: {
    color: '#888',
    fontSize: 12,
    marginBottom: 8,
  },
  positionPL: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  positionWinRate: {
    color: '#888',
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statsItem: {
    flex: 1,
    backgroundColor: '#0c0c0c',
    padding: 12,
    borderRadius: 8,
  },
  statsItemLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 4,
  },
  statsItemValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
