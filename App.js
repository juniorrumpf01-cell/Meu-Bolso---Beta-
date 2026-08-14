import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  SafeAreaView,
  StatusBar,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

// --- TEMA E CORES ---
const THEME = {
  primary: '#10B981', // Verde Esmeralda
  primaryLight: '#D1FAE5',
  accentBlue: '#3B82F6',
  accentRed: '#EF4444',
  accentOrange: '#F59E0B',
  accentPurple: '#8B5CF6',
  background: '#F8FAFC',
  card: '#FFFFFF',
  textMain: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',
  inputBg: '#F1F5F9',
};

const CATEGORIAS = [
  { id: 'Alimentação', icon: 'fast-food', color: '#F59E0B' },
  { id: 'Transporte', icon: 'car', color: '#3B82F6' },
  { id: 'Moradia', icon: 'home', color: '#8B5CF6' },
  { id: 'Lazer', icon: 'game-controller', color: '#EC4899' },
  { id: 'Saúde', icon: 'medkit', color: '#EF4444' },
  { id: 'Compras', icon: 'cart', color: '#06B6D4' },
  { id: 'Educação', icon: 'school', color: '#6366F1' },
  { id: 'Outros', icon: 'ellipsis-horizontal', color: '#64748B' },
];

const formatMoney = (val) => {
  const num = Number(val) || 0;
  return `R$ ${num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function App() {
  const [isOnboarding, setIsOnboarding] = useState(true);
  const [currentTab, setCurrentTab] = useState('INICIO'); // 'INICIO' | 'CARTOES' | 'RESUMO'

  // Dados
  const [recebimentos, setRecebimentos] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [cartoes, setCartoes] = useState([]);
  const [gastosFixos, setGastosFixos] = useState([]);

  // Modais
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [showGastoModal, setShowGastoModal] = useState(false);
  const [showRecebimentoModal, setShowRecebimentoModal] = useState(false);
  const [showCartaoModal, setShowCartaoModal] = useState(false);
  const [showGastoFixoModal, setShowGastoFixoModal] = useState(false);

  // Forms
  const [descGasto, setDescGasto] = useState('');
  const [valGasto, setValGasto] = useState('');
  const [catGasto, setCatGasto] = useState('Alimentação');
  const [metodoGasto, setMetodoGasto] = useState('PIX');
  const [cartaoIdGasto, setCartaoIdGasto] = useState(null);

  const [descReceb, setDescReceb] = useState('');
  const [valReceb, setValReceb] = useState('');

  const [nomeCartao, setNomeCartao] = useState('');
  const [limiteCartao, setLimiteCartao] = useState('');
  const [fechamentoCartao, setFechamentoCartao] = useState('01');
  const [vencimentoCartao, setVencimentoCartao] = useState('10');

  const [nomeFixo, setNomeFixo] = useState('');
  const [valFixo, setValFixo] = useState('');
  const [catFixo, setCatFixo] = useState('Moradia');

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const onboard = await AsyncStorage.getItem('@mb_onboard');
      const rec = await AsyncStorage.getItem('@mb_receb');
      const gas = await AsyncStorage.getItem('@mb_gastos');
      const car = await AsyncStorage.getItem('@mb_cartoes');
      const fix = await AsyncStorage.getItem('@mb_fixos');

      if (onboard === 'done') setIsOnboarding(false);
      if (rec) setRecebimentos(JSON.parse(rec));
      if (gas) setGastos(JSON.parse(gas));
      if (car) setCartoes(JSON.parse(car));
      if (fix) setGastosFixos(JSON.parse(fix));
    } catch (e) {
      console.log('Erro ao carregar dados:', e);
    }
  };

  const salvar = async (chave, dado) => {
    try {
      await AsyncStorage.setItem(chave, JSON.stringify(dado));
    } catch (e) {
      console.log('Erro ao salvar:', e);
    }
  };

  // Cálculos
  const totalRecebimentos = useMemo(
    () => recebimentos.reduce((a, b) => a + Number(b.valor || 0), 0),
    [recebimentos]
  );
  const totalGastos = useMemo(
    () => gastos.reduce((a, b) => a + Number(b.valor || 0), 0),
    [gastos]
  );
  const totalFixos = useMemo(
    () => gastosFixos.reduce((a, b) => a + Number(b.valor || 0), 0),
    [gastosFixos]
  );
  const saldoLivre = totalRecebimentos - (totalGastos + totalFixos);

  // Ações
  const finalizarOnboarding = async (salario, cartao) => {
    const listRec = salario > 0 ? [{ id: '1', descricao: 'Salário Mensal', valor: Number(salario), data: 'Hoje' }] : [];
    const listCar = cartao ? [{ id: '1', nome: cartao.nome, limite: Number(cartao.limite), fechamento: cartao.fechamento, vencimento: cartao.vencimento }] : [];

    setRecebimentos(listRec);
    setCartoes(listCar);
    setIsOnboarding(false);

    await AsyncStorage.setItem('@mb_onboard', 'done');
    await salvar('@mb_receb', listRec);
    await salvar('@mb_cartoes', listCar);
  };

  const addGasto = () => {
    if (!descGasto.trim() || !valGasto) return Alert.alert('Atenção', 'Informe a descrição e o valor.');
    const novo = {
      id: Date.now().toString(),
      descricao: descGasto,
      valor: parseFloat(valGasto.replace(',', '.')),
      categoria: catGasto,
      metodo: metodoGasto,
      cartaoId: metodoGasto === 'Crédito' ? cartaoIdGasto : null,
      data: new Date().toLocaleDateString('pt-BR'),
    };
    const lista = [novo, ...gastos];
    setGastos(lista);
    salvar('@mb_gastos', lista);
    setDescGasto('');
    setValGasto('');
    setShowGastoModal(false);
  };

  const addRecebimento = () => {
    if (!descReceb.trim() || !valReceb) return Alert.alert('Atenção', 'Informe a descrição e o valor.');
    const novo = {
      id: Date.now().toString(),
      descricao: descReceb,
      valor: parseFloat(valReceb.replace(',', '.')),
      data: new Date().toLocaleDateString('pt-BR'),
    };
    const lista = [novo, ...recebimentos];
    setRecebimentos(lista);
    salvar('@mb_receb', lista);
    setDescReceb('');
    setValReceb('');
    setShowRecebimentoModal(false);
  };

  const addCartao = () => {
    if (!nomeCartao.trim() || !limiteCartao) return Alert.alert('Atenção', 'Informe o nome e limite.');
    const novo = {
      id: Date.now().toString(),
      nome: nomeCartao,
      limite: parseFloat(limiteCartao.replace(',', '.')),
      fechamento: fechamentoCartao,
      vencimento: vencimentoCartao,
    };
    const lista = [...cartoes, novo];
    setCartoes(lista);
    salvar('@mb_cartoes', lista);
    setNomeCartao('');
    setLimiteCartao('');
    setShowCartaoModal(false);
  };

  const addGastoFixo = () => {
    if (!nomeFixo.trim() || !valFixo) return Alert.alert('Atenção', 'Informe o nome e valor.');
    const novo = {
      id: Date.now().toString(),
      nome: nomeFixo,
      valor: parseFloat(valFixo.replace(',', '.')),
      categoria: catFixo,
      pago: false,
    };
    const lista = [...gastosFixos, novo];
    setGastosFixos(lista);
    salvar('@mb_fixos', lista);
    setNomeFixo('');
    setValFixo('');
    setShowGastoFixoModal(false);
  };

  const togglePagoFixo = (id) => {
    const lista = gastosFixos.map((f) => (f.id === id ? { ...f, pago: !f.pago } : f));
    setGastosFixos(lista);
    salvar('@mb_fixos', lista);
  };

  if (isOnboarding) {
    return <OnboardingScreen onDone={finalizarOnboarding} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.background} />

      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Meu Bolso 💰</Text>
          <Text style={styles.subtitle}>Controle Financeiro Descomplicado</Text>
        </View>
        <TouchableOpacity
          onPress={() => Alert.alert('Meu Bolso', 'Aplicativo 100% offline e seguro.')}
        >
          <Ionicons name="person-circle" size={38} color={THEME.primary} />
        </TouchableOpacity>
      </View>

      {/* CONTEÚDO */}
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {currentTab === 'INICIO' && (
          <View style={styles.tabContent}>
            {/* CARDS DE SALDO */}
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>Saldo Livre Disponível</Text>
              <Text style={styles.heroValue}>{formatMoney(saldoLivre)}</Text>
              <View style={styles.heroRow}>
                <View>
                  <Text style={styles.heroSubLabel}>Entradas</Text>
                  <Text style={[styles.heroSubVal, { color: '#6EE7B7' }]}>
                    +{formatMoney(totalRecebimentos)}
                  </Text>
                </View>
                <View>
                  <Text style={styles.heroSubLabel}>Gastos do Mês</Text>
                  <Text style={[styles.heroSubVal, { color: '#FCA5A5' }]}>
                    -{formatMoney(totalGastos)}
                  </Text>
                </View>
              </View>
            </View>

            {/* LISTA DE ÚLTIMOS GASTOS */}
            <Text style={styles.sectionTitle}>Últimas Transações</Text>
            {gastos.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={42} color={THEME.textMuted} />
                <Text style={styles.emptyText}>Nenhum gasto registrado ainda.</Text>
                <Text style={styles.emptySub}>Toque no botão + para adicionar!</Text>
              </View>
            ) : (
              gastos.map((g) => (
                <View key={g.id} style={styles.itemCard}>
                  <View style={styles.itemLeft}>
                    <View style={styles.itemIcon}>
                      <Ionicons name="pricetag" size={20} color={THEME.primary} />
                    </View>
                    <View>
                      <Text style={styles.itemTitle}>{g.descricao}</Text>
                      <Text style={styles.itemSub}>{g.categoria} • {g.metodo}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemValue}>-{formatMoney(g.valor)}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {currentTab === 'CARTOES' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Meus Cartões de Crédito</Text>
            {cartoes.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="card-outline" size={42} color={THEME.textMuted} />
                <Text style={styles.emptyText}>Nenhum cartão cadastrado.</Text>
              </View>
            ) : (
              cartoes.map((c) => {
                const gastosCartao = gastos
                  .filter((g) => g.cartaoId === c.id || g.metodo === 'Crédito')
                  .reduce((a, b) => a + Number(b.valor || 0), 0);
                const pct = Math.min((gastosCartao / (c.limite || 1)) * 100, 100);

                return (
                  <View key={c.id} style={styles.creditCard}>
                    <Text style={styles.creditCardName}>{c.nome}</Text>
                    <Text style={styles.creditCardLimit}>Limite: {formatMoney(c.limite)}</Text>
                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${pct}%` }]} />
                    </View>
                    <Text style={styles.creditCardFatura}>
                      Fatura atual: {formatMoney(gastosCartao)} ({pct.toFixed(0)}%)
                    </Text>
                  </View>
                );
              })
            )}
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setShowCartaoModal(true)}>
              <Ionicons name="add" size={20} color={THEME.primary} />
              <Text style={styles.outlineBtnText}>Cadastrar Novo Cartão</Text>
            </TouchableOpacity>
          </View>
        )}

        {currentTab === 'RESUMO' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Gastos Fixos & Recorrentes</Text>
            {gastosFixos.map((f) => (
              <TouchableOpacity
                key={f.id}
                style={[styles.itemCard, f.pago && { opacity: 0.6 }]}
                onPress={() => togglePagoFixo(f.id)}
              >
                <View style={styles.itemLeft}>
                  <Ionicons
                    name={f.pago ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={f.pago ? THEME.primary : THEME.textMuted}
                  />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={[styles.itemTitle, f.pago && { textDecorationLine: 'line-through' }]}>
                      {f.nome}
                    </Text>
                    <Text style={styles.itemSub}>{f.categoria}</Text>
                  </View>
                </View>
                <Text style={styles.itemValue}>{formatMoney(f.valor)}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setShowGastoFixoModal(true)}>
              <Ionicons name="add" size={20} color={THEME.primary} />
              <Text style={styles.outlineBtnText}>Adicionar Gasto Fixo</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* BARRA INFERIOR DE ABAS */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('INICIO')}>
          <Ionicons name={currentTab === 'INICIO' ? 'wallet' : 'wallet-outline'} size={24} color={currentTab === 'INICIO' ? THEME.primary : THEME.textMuted} />
          <Text style={[styles.navText, currentTab === 'INICIO' && styles.navTextActive]}>Início</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.fabBtn} onPress={() => setShowQuickMenu(true)}>
          <Ionicons name="add" size={32} color="#FFF" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('CARTOES')}>
          <Ionicons name={currentTab === 'CARTOES' ? 'card' : 'card-outline'} size={24} color={currentTab === 'CARTOES' ? THEME.primary : THEME.textMuted} />
          <Text style={[styles.navText, currentTab === 'CARTOES' && styles.navTextActive]}>Cartões</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => setCurrentTab('RESUMO')}>
          <Ionicons name={currentTab === 'RESUMO' ? 'pie-chart' : 'pie-chart-outline'} size={24} color={currentTab === 'RESUMO' ? THEME.primary : THEME.textMuted} />
          <Text style={[styles.navText, currentTab === 'RESUMO' && styles.navTextActive]}>Resumo</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL MENU + */}
      <Modal visible={showQuickMenu} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowQuickMenu(false)}>
          <View style={styles.quickModal}>
            <Text style={styles.modalTitle}>Adicionar</Text>
            <View style={styles.quickGrid}>
              <TouchableOpacity style={[styles.quickItem, { backgroundColor: '#FEE2E2' }]} onPress={() => { setShowQuickMenu(false); setShowGastoModal(true); }}>
                <Ionicons name="arrow-down-circle" size={28} color={THEME.accentRed} />
                <Text style={{ color: THEME.accentRed, fontWeight: 'bold', marginTop: 4 }}>Gasto</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickItem, { backgroundColor: '#D1FAE5' }]} onPress={() => { setShowQuickMenu(false); setShowRecebimentoModal(true); }}>
                <Ionicons name="arrow-up-circle" size={28} color={THEME.primary} />
                <Text style={{ color: THEME.primary, fontWeight: 'bold', marginTop: 4 }}>Entrada</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickItem, { backgroundColor: '#EDE9FE' }]} onPress={() => { setShowQuickMenu(false); setShowCartaoModal(true); }}>
                <Ionicons name="card" size={28} color={THEME.accentPurple} />
                <Text style={{ color: THEME.accentPurple, fontWeight: 'bold', marginTop: 4 }}>Cartão</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.quickItem, { backgroundColor: '#DBEAFE' }]} onPress={() => { setShowQuickMenu(false); setShowGastoFixoModal(true); }}>
                <Ionicons name="calendar" size={28} color={THEME.accentBlue} />
                <Text style={{ color: THEME.accentBlue, fontWeight: 'bold', marginTop: 4 }}>Fixo</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* MODAL NOVO GASTO */}
      <Modal visible={showGastoModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <Text style={styles.modalHeader}>Registrar Gasto 💸</Text>
          <TextInput style={styles.input} placeholder="Descrição (ex: Almoço)" value={descGasto} onChangeText={setDescGasto} />
          <TextInput style={styles.input} placeholder="Valor (ex: 25.50)" keyboardType="numeric" value={valGasto} onChangeText={setValGasto} />

          <Text style={styles.label}>Categoria:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
            {CATEGORIAS.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, catGasto === cat.id && { backgroundColor: THEME.primary }]}
                onPress={() => setCatGasto(cat.id)}
              >
                <Text style={[styles.chipText, catGasto === cat.id && { color: '#FFF' }]}>{cat.id}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Método de Pagamento:</Text>
          <View style={styles.row}>
            {['PIX', 'Débito', 'Crédito', 'Dinheiro'].map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.chip, metodoGasto === m && { backgroundColor: THEME.accentBlue }]}
                onPress={() => setMetodoGasto(m)}
              >
                <Text style={[styles.chipText, metodoGasto === m && { color: '#FFF' }]}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={addGasto}>
            <Text style={styles.primaryBtnText}>Salvar Gasto</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowGastoModal(false)}>
            <Text style={styles.cancelBtnText}>Cancelar</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>

      {/* MODAL NOVA ENTRADA */}
      <Modal visible={showRecebimentoModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <Text style={styles.modalHeader}>Nova Entrada / Renda 💵</Text>
          <TextInput style={styles.input} placeholder="Descrição (ex: Freelance)" value={descReceb} onChangeText={setDescReceb} />
          <TextInput style={styles.input} placeholder="Valor (ex: 500.00)" keyboardType="numeric" value={valReceb} onChangeText={setValReceb} />

          <TouchableOpacity style={styles.primaryBtn} onPress={addRecebimento}>
            <Text style={styles.primaryBtnText}>Salvar Entrada</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowRecebimentoModal(false)}>
            <Text style={styles.cancelBtnText}>Cancelar</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>

      {/* MODAL NOVO CARTÃO */}
      <Modal visible={showCartaoModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <Text style={styles.modalHeader}>Cadastrar Cartão 💳</Text>
          <TextInput style={styles.input} placeholder="Nome do Cartão (ex: Nubank)" value={nomeCartao} onChangeText={setNomeCartao} />
          <TextInput style={styles.input} placeholder="Limite Total (ex: 2000.00)" keyboardType="numeric" value={limiteCartao} onChangeText={setLimiteCartao} />

          <TouchableOpacity style={styles.primaryBtn} onPress={addCartao}>
            <Text style={styles.primaryBtnText}>Salvar Cartão</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCartaoModal(false)}>
            <Text style={styles.cancelBtnText}>Cancelar</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>

      {/* MODAL GASTO FIXO */}
      <Modal visible={showGastoFixoModal} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <Text style={styles.modalHeader}>Novo Gasto Fixo 📅</Text>
          <TextInput style={styles.input} placeholder="Nome (ex: Internet / Aluguel)" value={nomeFixo} onChangeText={setNomeFixo} />
          <TextInput style={styles.input} placeholder="Valor Estimado (ex: 120.00)" keyboardType="numeric" value={valFixo} onChangeText={setValFixo} />

          <TouchableOpacity style={styles.primaryBtn} onPress={addGastoFixo}>
            <Text style={styles.primaryBtnText}>Salvar Gasto Fixo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowGastoFixoModal(false)}>
            <Text style={styles.cancelBtnText}>Cancelar</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// --- TELA DE ONBOARDING ---
function OnboardingScreen({ onDone }) {
  const [salario, setSalario] = useState('');
  const [nomeCartao, setNomeCartao] = useState('');
  const [limiteCartao, setLimiteCartao] = useState('');

  return (
    <SafeAreaView style={[styles.container, { padding: 24, justifyContent: 'center' }]}>
      <Text style={[styles.title, { fontSize: 28, textAlign: 'center' }]}>Bem-vindo ao Meu Bolso! 💰</Text>
      <Text style={[styles.subtitle, { textAlign: 'center', marginBottom: 30 }]}>
        Vamos configurar seus primeiros dados para organizar suas finanças:
      </Text>

      <Text style={styles.label}>Qual a sua renda mensal estimada?</Text>
      <TextInput
        style={styles.input}
        placeholder="R$ 3.000,00"
        keyboardType="numeric"
        value={salario}
        onChangeText={setSalario}
      />

      <Text style={styles.label}>Possui algum cartão de crédito? (Opcional)</Text>
      <TextInput
        style={styles.input}
        placeholder="Nome (ex: Nubank)"
        value={nomeCartao}
        onChangeText={setNomeCartao}
      />
      {nomeCartao ? (
        <TextInput
          style={styles.input}
          placeholder="Limite (ex: 2500)"
          keyboardType="numeric"
          value={limiteCartao}
          onChangeText={setLimiteCartao}
        />
      ) : null}

      <TouchableOpacity
        style={[styles.primaryBtn, { marginTop: 20 }]}
        onPress={() => {
          const s = parseFloat(salario.replace(',', '.')) || 0;
          const c = nomeCartao.trim() ? { nome: nomeCartao, limite: parseFloat(limiteCartao) || 1000, fechamento: '01', vencimento: '10' } : null;
          onDone(s, c);
        }}
      >
        <Text style={styles.primaryBtnText}>Começar a Usar 🚀</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// --- ESTILOS ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  title: { fontSize: 22, fontWeight: 'bold', color: THEME.textMain },
  subtitle: { fontSize: 13, color: THEME.textMuted },
  tabContent: { paddingHorizontal: 20, paddingTop: 10 },
  heroCard: {
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  heroLabel: { color: '#94A3B8', fontSize: 13, fontWeight: '600' },
  heroValue: { color: '#FFFFFF', fontSize: 32, fontWeight: 'bold', marginVertical: 6 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#334155' },
  heroSubLabel: { color: '#94A3B8', fontSize: 12 },
  heroSubVal: { fontSize: 16, fontWeight: 'bold', marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', color: THEME.textMain, marginBottom: 12 },
  emptyCard: { backgroundColor: THEME.card, padding: 30, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  emptyText: { fontWeight: 'bold', color: THEME.textMain, marginTop: 8 },
  emptySub: { color: THEME.textMuted, fontSize: 12, marginTop: 4 },
  itemCard: {
    backgroundColor: THEME.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center' },
  itemIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: THEME.primaryLight, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: THEME.textMain },
  itemSub: { fontSize: 12, color: THEME.textMuted, marginTop: 2 },
  itemValue: { fontSize: 15, fontWeight: 'bold', color: THEME.accentRed },
  creditCard: {
    backgroundColor: THEME.accentPurple,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },
  creditCardName: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  creditCardLimit: { color: '#E9D5FF', fontSize: 13, marginTop: 4 },
  progressBarBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 3, marginVertical: 12 },
  progressBarFill: { height: 6, backgroundColor: '#FFF', borderRadius: 3 },
  creditCardFatura: { color: '#FFF', fontSize: 13, fontWeight: '500' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: THEME.primary,
    borderStyle: 'dashed',
    marginTop: 10,
  },
  outlineBtnText: { color: THEME.primary, fontWeight: 'bold', marginLeft: 6 },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: THEME.card,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  navItem: { alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 11, color: THEME.textMuted, marginTop: 2 },
  navTextActive: { color: THEME.primary, fontWeight: 'bold' },
  fabBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: THEME.primary,
    justifyContent: 'center',
    alignItems: 'center',
    top: -16,
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  quickModal: { backgroundColor: THEME.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: THEME.textMain, marginBottom: 16, textAlign: 'center' },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  quickItem: { width: '22%', aspectRatio: 1, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  modalContainer: { flex: 1, backgroundColor: THEME.card, padding: 24 },
  modalHeader: { fontSize: 22, fontWeight: 'bold', color: THEME.textMain, marginBottom: 20 },
  input: { backgroundColor: THEME.inputBg, borderRadius: 12, padding: 14, fontSize: 15, marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: THEME.textMuted, marginBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: THEME.inputBg, marginRight: 8, marginBottom: 8 },
  chipText: { fontSize: 13, color: THEME.textMain, fontWeight: '500' },
  row: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
  primaryBtn: { backgroundColor: THEME.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 14 },
  primaryBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  cancelBtn: { padding: 14, alignItems: 'center', marginTop: 8 },
  cancelBtnText: { color: THEME.textMuted, fontSize: 14, fontWeight: '600' },
});