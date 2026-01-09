import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Playbook {
  id: string;
  name: string;
  description: string;
  entry_rules: string;
  exit_rules: string;
  risk_management: string;
  notes: string;
  created_at: string;
}

export default function PlaybooksScreen() {
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState('');
  
  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [entryRules, setEntryRules] = useState('');
  const [exitRules, setExitRules] = useState('');
  const [riskManagement, setRiskManagement] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchPlaybooks();
  }, []);

  const fetchPlaybooks = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/playbooks`);
      const data = await response.json();
      setPlaybooks(data);
    } catch (error) {
      console.error('Error fetching playbooks:', error);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingId('');
    setName('');
    setDescription('');
    setEntryRules('');
    setExitRules('');
    setRiskManagement('');
    setNotes('');
    setShowModal(true);
  };

  const openEditModal = (playbook: Playbook) => {
    setEditingId(playbook.id);
    setName(playbook.name);
    setDescription(playbook.description);
    setEntryRules(playbook.entry_rules);
    setExitRules(playbook.exit_rules);
    setRiskManagement(playbook.risk_management);
    setNotes(playbook.notes);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a playbook name');
      return;
    }

    try {
      const playbookData = {
        name,
        description,
        entry_rules: entryRules,
        exit_rules: exitRules,
        risk_management: riskManagement,
        notes,
      };

      const url = editingId
        ? `${EXPO_PUBLIC_BACKEND_URL}/api/playbooks/${editingId}`
        : `${EXPO_PUBLIC_BACKEND_URL}/api/playbooks`;
      
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(playbookData),
      });

      if (response.ok) {
        setShowModal(false);
        fetchPlaybooks();
        Alert.alert('Success', `Playbook ${editingId ? 'updated' : 'created'} successfully`);
      }
    } catch (error) {
      console.error('Error saving playbook:', error);
      Alert.alert('Error', 'Failed to save playbook');
    }
  };

  const deletePlaybook = async (id: string) => {
    Alert.alert(
      'Delete Playbook',
      'Are you sure you want to delete this playbook?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/playbooks/${id}`, {
                method: 'DELETE',
              });
              fetchPlaybooks();
            } catch (error) {
              console.error('Error deleting playbook:', error);
            }
          },
        },
      ]
    );
  };

  const renderPlaybook = ({ item }: { item: Playbook }) => (
    <View style={styles.playbookCard}>
      <View style={styles.playbookHeader}>
        <Text style={styles.playbookName}>{item.name}</Text>
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => openEditModal(item)}
            style={styles.actionButton}
          >
            <Ionicons name="pencil" size={20} color="#4CAF50" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => deletePlaybook(item.id)}
            style={styles.actionButton}
          >
            <Ionicons name="trash-outline" size={20} color="#ff4444" />
          </TouchableOpacity>
        </View>
      </View>
      {item.description ? (
        <Text style={styles.playbookDescription}>{item.description}</Text>
      ) : null}
      {item.entry_rules ? (
        <Text style={styles.playbookRule}>Entry: {item.entry_rules}</Text>
      ) : null}
      {item.exit_rules ? (
        <Text style={styles.playbookRule}>Exit: {item.exit_rules}</Text>
      ) : null}
    </View>
  );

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
        <Text style={styles.headerTitle}>My Playbooks</Text>
        <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
          <Ionicons name="add-circle" size={28} color="#4CAF50" />
        </TouchableOpacity>
      </View>

      {playbooks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="book-outline" size={64} color="#444" />
          <Text style={styles.emptyText}>No playbooks yet</Text>
          <Text style={styles.emptySubtext}>
            Create your first trading strategy playbook
          </Text>
        </View>
      ) : (
        <FlatList
          data={playbooks}
          renderItem={renderPlaybook}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* Create/Edit Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingId ? 'Edit' : 'Create'} Playbook
            </Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.saveText}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Breakout Strategy"
                placeholderTextColor="#666"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Brief description of this strategy..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={3}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Entry Rules</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="When to enter trades..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={4}
                value={entryRules}
                onChangeText={setEntryRules}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Exit Rules</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="When to exit trades..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={4}
                value={exitRules}
                onChangeText={setExitRules}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Risk Management</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Risk rules and position sizing..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={3}
                value={riskManagement}
                onChangeText={setRiskManagement}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Additional notes..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={3}
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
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
    padding: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  addButton: {
    padding: 4,
  },
  listContent: {
    padding: 16,
  },
  playbookCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  playbookHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  playbookName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  playbookDescription: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 8,
  },
  playbookRule: {
    color: '#888',
    fontSize: 13,
    marginTop: 4,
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
  modalContainer: {
    flex: 1,
    backgroundColor: '#0c0c0c',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveText: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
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
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
