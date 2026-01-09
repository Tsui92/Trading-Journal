import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const SYMBOLS = ['US100', 'XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'Other'];
const POSITION_TYPES = ['Long', 'Short'];

export default function AddTradeScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showSymbolModal, setShowSymbolModal] = useState(false);
  const [showTagsModal, setShowTagsModal] = useState(false);
  const [showPlaybookModal, setShowPlaybookModal] = useState(false);

  // Tags and Playbooks data
  const [availableTags, setAvailableTags] = useState<any>({});
  const [playbooks, setPlaybooks] = useState<any[]>([]);

  // Form state
  const [symbol, setSymbol] = useState('US100');
  const [positionType, setPositionType] = useState('Long');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [lotSize, setLotSize] = useState('');
  const [riskPercentage, setRiskPercentage] = useState('');
  const [profitLossType, setProfitLossType] = useState('Profit'); // 'Profit' or 'Loss'
  const [profitLossAmount, setProfitLossAmount] = useState('');
  const [strategy, setStrategy] = useState('');
  const [comments, setComments] = useState('');
  const [tradeDate, setTradeDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [image, setImage] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedPlaybook, setSelectedPlaybook] = useState('');
  const [rating, setRating] = useState(0);

  // Fetch tags and playbooks on mount
  React.useEffect(() => {
    fetchTagsAndPlaybooks();
  }, []);

  const fetchTagsAndPlaybooks = async () => {
    try {
      const [tagsResponse, playbooksResponse] = await Promise.all([
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/tags`),
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/playbooks`),
      ]);
      const tagsData = await tagsResponse.json();
      const playbooksData = await playbooksResponse.json();
      setAvailableTags(tagsData);
      setPlaybooks(playbooksData);
    } catch (error) {
      console.error('Error fetching tags/playbooks:', error);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleSubmit = async () => {
    // Validation
    if (!symbol || !entryPrice || !exitPrice || !lotSize || !riskPercentage || !profitLossAmount) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      // Calculate profit/loss with correct sign
      const profitLossValue = profitLossType === 'Loss' 
        ? -Math.abs(parseFloat(profitLossAmount))
        : Math.abs(parseFloat(profitLossAmount));

      const tradeData = {
        symbol,
        position_type: positionType,
        entry_price: parseFloat(entryPrice),
        exit_price: parseFloat(exitPrice),
        lot_size: parseFloat(lotSize),
        risk_percentage: parseFloat(riskPercentage),
        profit_loss: profitLossValue,
        strategy,
        comments,
        image,
        tags: selectedTags,
        playbook_id: selectedPlaybook,
        rating,
        trade_date: tradeDate.toISOString(),
      };

      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/trades`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tradeData),
      });

      if (response.ok) {
        Alert.alert('Success', 'Trade added successfully', [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setEntryPrice('');
              setExitPrice('');
              setLotSize('');
              setRiskPercentage('');
              setProfitLossType('Profit');
              setProfitLossAmount('');
              setStrategy('');
              setComments('');
              setImage('');
              router.push('/trades');
            },
          },
        ]);
      } else {
        Alert.alert('Error', 'Failed to add trade');
      }
    } catch (error) {
      console.error('Error adding trade:', error);
      Alert.alert('Error', 'Failed to add trade');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Add New Trade</Text>

        {/* Symbol Picker Modal */}
        <Modal
          visible={showSymbolModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowSymbolModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Symbol</Text>
                <TouchableOpacity onPress={() => setShowSymbolModal(false)}>
                  <Ionicons name="close" size={28} color="#fff" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.modalScrollView}>
                {SYMBOLS.map((sym) => (
                  <TouchableOpacity
                    key={sym}
                    style={[
                      styles.symbolOption,
                      symbol === sym && styles.symbolOptionSelected,
                    ]}
                    onPress={() => {
                      setSymbol(sym);
                      setShowSymbolModal(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.symbolOptionText,
                        symbol === sym && styles.symbolOptionTextSelected,
                      ]}
                    >
                      {sym}
                    </Text>
                    {symbol === sym && (
                      <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Tags Modal */}
        <Modal
          visible={showTagsModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowTagsModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Tags</Text>
                <TouchableOpacity onPress={() => setShowTagsModal(false)}>
                  <Ionicons name="close" size={28} color="#fff" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.modalScrollView}>
                {Object.entries(availableTags).map(([category, tags]) => (
                  <View key={category}>
                    <Text style={styles.categoryTitle}>{category.toUpperCase()}</Text>
                    {(tags as string[]).map((tag) => (
                      <TouchableOpacity
                        key={tag}
                        style={styles.symbolOption}
                        onPress={() => {
                          if (selectedTags.includes(tag)) {
                            setSelectedTags(selectedTags.filter(t => t !== tag));
                          } else {
                            setSelectedTags([...selectedTags, tag]);
                          }
                        }}
                      >
                        <Text style={styles.symbolOptionText}>{tag}</Text>
                        {selectedTags.includes(tag) && (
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

        {/* Playbook Modal */}
        <Modal
          visible={showPlaybookModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowPlaybookModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Playbook</Text>
                <TouchableOpacity onPress={() => setShowPlaybookModal(false)}>
                  <Ionicons name="close" size={28} color="#fff" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.modalScrollView}>
                <TouchableOpacity
                  style={styles.symbolOption}
                  onPress={() => {
                    setSelectedPlaybook('');
                    setShowPlaybookModal(false);
                  }}
                >
                  <Text style={styles.symbolOptionText}>None</Text>
                  {!selectedPlaybook && (
                    <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                  )}
                </TouchableOpacity>
                {playbooks.map((pb) => (
                  <TouchableOpacity
                    key={pb.id}
                    style={[
                      styles.symbolOption,
                      selectedPlaybook === pb.id && styles.symbolOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedPlaybook(pb.id);
                      setShowPlaybookModal(false);
                    }}
                  >
                    <Text style={styles.symbolOptionText}>{pb.name}</Text>
                    {selectedPlaybook === pb.id && (
                      <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Symbol Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Symbol *</Text>
          <TouchableOpacity
            style={styles.selectorButton}
            onPress={() => setShowSymbolModal(true)}
          >
            <Text style={styles.selectorButtonText}>{symbol}</Text>
            <Ionicons name="chevron-down" size={20} color="#888" />
          </TouchableOpacity>
        </View>

        {/* Position Type */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Position Type *</Text>
          <View style={styles.positionButtons}>
            <TouchableOpacity
              style={[
                styles.positionButton,
                positionType === 'Long' && styles.positionButtonActive,
                positionType === 'Long' && styles.longButton,
              ]}
              onPress={() => setPositionType('Long')}
            >
              <Text
                style={[
                  styles.positionButtonText,
                  positionType === 'Long' && styles.positionButtonTextActive,
                ]}
              >
                Long
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.positionButton,
                positionType === 'Short' && styles.positionButtonActive,
                positionType === 'Short' && styles.shortButton,
              ]}
              onPress={() => setPositionType('Short')}
            >
              <Text
                style={[
                  styles.positionButtonText,
                  positionType === 'Short' && styles.positionButtonTextActive,
                ]}
              >
                Short
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Entry Price */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Entry Price *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 20500.50"
            placeholderTextColor="#666"
            keyboardType="decimal-pad"
            value={entryPrice}
            onChangeText={setEntryPrice}
          />
        </View>

        {/* Exit Price */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Exit Price *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 20650.75"
            placeholderTextColor="#666"
            keyboardType="decimal-pad"
            value={exitPrice}
            onChangeText={setExitPrice}
          />
        </View>

        {/* Lot Size */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Lot Size *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 0.01"
            placeholderTextColor="#666"
            keyboardType="decimal-pad"
            value={lotSize}
            onChangeText={setLotSize}
          />
        </View>

        {/* Risk Percentage */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Risk % *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 2"
            placeholderTextColor="#666"
            keyboardType="decimal-pad"
            value={riskPercentage}
            onChangeText={setRiskPercentage}
          />
        </View>

        {/* Profit/Loss */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Result *</Text>
          <View style={styles.positionButtons}>
            <TouchableOpacity
              style={[
                styles.positionButton,
                profitLossType === 'Profit' && styles.positionButtonActive,
                profitLossType === 'Profit' && styles.longButton,
              ]}
              onPress={() => setProfitLossType('Profit')}
            >
              <Text
                style={[
                  styles.positionButtonText,
                  profitLossType === 'Profit' && styles.positionButtonTextActive,
                ]}
              >
                Profit
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.positionButton,
                profitLossType === 'Loss' && styles.positionButtonActive,
                profitLossType === 'Loss' && styles.shortButton,
              ]}
              onPress={() => setProfitLossType('Loss')}
            >
              <Text
                style={[
                  styles.positionButtonText,
                  profitLossType === 'Loss' && styles.positionButtonTextActive,
                ]}
              >
                Loss
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Amount */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Amount ($) *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 150.25"
            placeholderTextColor="#666"
            keyboardType="decimal-pad"
            value={profitLossAmount}
            onChangeText={setProfitLossAmount}
          />
        </View>

        {/* Trade Date */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Trade Date</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateButtonText}>
              {tradeDate.toLocaleDateString()}
            </Text>
            <Ionicons name="calendar-outline" size={20} color="#4CAF50" />
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={tradeDate}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  setTradeDate(selectedDate);
                }
              }}
            />
          )}
        </View>

        {/* Strategy */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Strategy</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Breakout, Scalping"
            placeholderTextColor="#666"
            value={strategy}
            onChangeText={setStrategy}
          />
        </View>

        {/* Comments */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Comments</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add notes about this trade..."
            placeholderTextColor="#666"
            multiline
            numberOfLines={4}
            value={comments}
            onChangeText={setComments}
          />
        </View>

        {/* Trade Rating */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Trade Execution Rating</Text>
          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                style={styles.starButton}
              >
                <Ionicons
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={36}
                  color={star <= rating ? '#FFD700' : '#666'}
                />
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.ratingHint}>
            {rating === 0 && 'Rate how well you executed this trade'}
            {rating === 1 && 'Poor execution'}
            {rating === 2 && 'Below average'}
            {rating === 3 && 'Average execution'}
            {rating === 4 && 'Good execution'}
            {rating === 5 && 'Excellent execution!'}
          </Text>
        </View>

        {/* Tags */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tags (Optional)</Text>
          <TouchableOpacity
            style={styles.selectorButton}
            onPress={() => setShowTagsModal(true)}
          >
            <Text style={styles.selectorButtonText}>
              {selectedTags.length > 0 
                ? `${selectedTags.length} tags selected`
                : 'Select tags...'}
            </Text>
            <Ionicons name="pricetags-outline" size={20} color="#888" />
          </TouchableOpacity>
          {selectedTags.length > 0 && (
            <View style={styles.tagsContainer}>
              {selectedTags.map((tag) => (
                <View key={tag} style={styles.tagBadge}>
                  <Text style={styles.tagText}>{tag}</Text>
                  <TouchableOpacity
                    onPress={() => setSelectedTags(selectedTags.filter(t => t !== tag))}
                  >
                    <Ionicons name="close-circle" size={16} color="#888" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Playbook */}
        {playbooks.length > 0 && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Playbook (Optional)</Text>
            <TouchableOpacity
              style={styles.selectorButton}
              onPress={() => setShowPlaybookModal(true)}
            >
              <Text style={styles.selectorButtonText}>
                {selectedPlaybook
                  ? playbooks.find(p => p.id === selectedPlaybook)?.name
                  : 'Select playbook...'}
              </Text>
              <Ionicons name="book-outline" size={20} color="#888" />
            </TouchableOpacity>
          </View>
        )}

        {/* Image Upload */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Screenshot/Chart</Text>
          <View style={styles.imageButtons}>
            <TouchableOpacity style={styles.imageButton} onPress={takePhoto}>
              <Ionicons name="camera" size={24} color="#4CAF50" />
              <Text style={styles.imageButtonText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
              <Ionicons name="images" size={24} color="#4CAF50" />
              <Text style={styles.imageButtonText}>Choose Photo</Text>
            </TouchableOpacity>
          </View>
          {image !== '' && (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: image }} style={styles.imagePreview} />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => setImage('')}
              >
                <Ionicons name="close-circle" size={32} color="#ff4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Add Trade</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0c0c',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 12,
    color: '#fff',
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    overflow: 'hidden',
    minHeight: 50,
    justifyContent: 'center',
  },
  picker: {
    color: '#fff',
    height: 50,
    fontSize: 16,
  },
  selectorButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    minHeight: 50,
  },
  selectorButtonText: {
    color: '#fff',
    fontSize: 16,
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
  modalScrollView: {
    maxHeight: 400,
  },
  symbolOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  symbolOptionSelected: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  symbolOptionText: {
    color: '#fff',
    fontSize: 18,
  },
  symbolOptionTextSelected: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  positionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  positionButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
  },
  positionButtonActive: {
    borderWidth: 2,
  },
  longButton: {
    borderColor: '#4CAF50',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  shortButton: {
    borderColor: '#ff4444',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
  },
  positionButtonText: {
    color: '#888',
    fontSize: 16,
    fontWeight: 'bold',
  },
  positionButtonTextActive: {
    color: '#fff',
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 12,
  },
  dateButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  imageButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  imageButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 12,
  },
  imageButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  imagePreviewContainer: {
    marginTop: 12,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  tagText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '500',
  },
  categoryTitle: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: 'bold',
    padding: 12,
    paddingLeft: 20,
    backgroundColor: '#0c0c0c',
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  starButton: {
    padding: 4,
  },
  ratingHint: {
    color: '#888',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
});
