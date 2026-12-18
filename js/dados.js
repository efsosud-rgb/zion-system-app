// Dados do Zion System no aparelho (localStorage, chave zion-system:v1).
// Mesmos dados de demonstração do sistema local: 15 produtos (5 a granel),
// 3 clientes, 2 fornecedores, 4 usuários com PIN.
export const CHAVE = "zion-system:v1";

export const USUARIOS_SEED = [
  { nome: "Administrador", usuario: "admin", pin: "1234", papel: "administrador" },
  { nome: "Gerente", usuario: "gerente", pin: "2345", papel: "gerente" },
  { nome: "Caixa", usuario: "caixa", pin: "3456", papel: "caixa" },
  { nome: "Estoquista", usuario: "estoquista", pin: "4567", papel: "estoque" },
];

// preço e custo em centavos; estoque em unidade ou kg (granel).
export const PRODUTOS_SEED = [
  { id: 1, nome: "Ração Cão Adulto Carne 15kg", codigo: "7891000000011", categoria: "Ração Cães", unidade: "pct", custo: 9800, preco: 13990, estoque: 25, minimo: 5, granel: false },
  { id: 2, nome: "Ração Cão Filhote Frango 10kg", codigo: "7891000000028", categoria: "Ração Cães", unidade: "pct", custo: 7650, preco: 10990, estoque: 18, minimo: 5, granel: false },
  { id: 3, nome: "Ração Gato Adulto Salmão 7,5kg", codigo: "7891000000035", categoria: "Ração Gatos", unidade: "pct", custo: 6400, preco: 9490, estoque: 20, minimo: 5, granel: false },
  { id: 4, nome: "Ração Gato Filhote 3kg", codigo: "7891000000042", categoria: "Ração Gatos", unidade: "pct", custo: 3200, preco: 4990, estoque: 15, minimo: 5, granel: false },
  { id: 5, nome: "Sachê Cão Carne 100g", codigo: "7891000000059", categoria: "Sachês", unidade: "un", custo: 180, preco: 349, estoque: 120, minimo: 30, granel: false },
  { id: 6, nome: "Sachê Gato Frango 85g", codigo: "7891000000066", categoria: "Sachês", unidade: "un", custo: 160, preco: 329, estoque: 140, minimo: 30, granel: false },
  { id: 7, nome: "Petisco Biscoito Ossinho 500g", codigo: "7891000000073", categoria: "Petiscos", unidade: "pct", custo: 650, preco: 1290, estoque: 40, minimo: 10, granel: false },
  { id: 8, nome: "Areia Higiênica Gatos 4kg", codigo: "7891000000080", categoria: "Higiene", unidade: "pct", custo: 990, preco: 1890, estoque: 35, minimo: 10, granel: false },
  { id: 9, nome: "Shampoo Neutro Pet 500ml", codigo: "7891000000097", categoria: "Higiene", unidade: "un", custo: 1100, preco: 2190, estoque: 28, minimo: 8, granel: false },
  { id: 10, nome: "Brinquedo Bola Corda", codigo: "7891000000103", categoria: "Brinquedos", unidade: "un", custo: 750, preco: 1590, estoque: 22, minimo: 5, granel: false },
  { id: 11, nome: "Ração Cão Adulto Granel", codigo: "7891000000110", categoria: "Ração a Granel", unidade: "kg", custo: 720, preco: 1190, estoque: 120, minimo: 20, granel: true },
  { id: 12, nome: "Ração Cão Filhote Granel", codigo: "7891000000127", categoria: "Ração a Granel", unidade: "kg", custo: 840, preco: 1390, estoque: 80, minimo: 20, granel: true },
  { id: 13, nome: "Ração Gato Adulto Granel", codigo: "7891000000134", categoria: "Ração a Granel", unidade: "kg", custo: 900, preco: 1490, estoque: 90, minimo: 20, granel: true },
  { id: 14, nome: "Ração Gato Castrado Granel", codigo: "7891000000141", categoria: "Ração a Granel", unidade: "kg", custo: 1050, preco: 1790, estoque: 60, minimo: 15, granel: true },
  { id: 15, nome: "Ração Cão Raças Pequenas Granel", codigo: "7891000000158", categoria: "Ração a Granel", unidade: "kg", custo: 890, preco: 1490, estoque: 70, minimo: 15, granel: true },
];

export const CLIENTES_SEED = [
  { id: 1, nome: "Maria da Silva", cpf: "123.456.789-00", telefone: "(21) 98888-1111", endereco: "Rua das Flores, 123 - Itaguaí/RJ", limiteFiado: 50000, pontos: 120 },
  { id: 2, nome: "João Pereira", cpf: "987.654.321-00", telefone: "(21) 97777-2222", endereco: "Av. Central, 456 - Itaguaí/RJ", limiteFiado: 20000, pontos: 40 },
  { id: 3, nome: "Ana Souza", cpf: "456.789.123-00", telefone: "(21) 96666-3333", endereco: "Rua do Comércio, 789 - Itaguaí/RJ", limiteFiado: 0, pontos: 0 },
];

export const FORNECEDORES_SEED = [
  { id: 1, nome: "PetFood Distribuidora Ltda", cnpj: "12.345.678/0001-90", telefone: "(21) 3333-4444", email: "vendas@petfood.com.br" },
  { id: 2, nome: "AgroPet Atacado S.A.", cnpj: "98.765.432/0001-10", telefone: "(21) 2222-5555", email: "pedidos@agropet.com.br" },
];

export function criarBanco() {
  return {
    formato: 1,
    criadoEm: new Date().toISOString().slice(0, 10),
    usuarios: USUARIOS_SEED.map((u) => ({ ...u, precisaTrocarPin: true })),
    produtos: PRODUTOS_SEED.map((p) => ({ ...p })),
    clientes: CLIENTES_SEED.map((c) => ({ ...c })),
    fornecedores: FORNECEDORES_SEED.map((f) => ({ ...f })),
    vendas: [],
    entradasFinanceiras: [],
    promocoes: [
      { id: 1, nome: "Ração a granel com 5% off", tipo: "categoria", alvo: "Ração a Granel", desconto: 5, ativa: true },
    ],
    vendaPausada: null,
    caixa: { aberto: false, abertoEm: null, saldoInicial: 0 },
    sincronizacao: { supabaseUrl: "", supabaseKey: "", workerUrl: "", ultima: null, status: "local" },
  };
}

export function carregar(armazenamento) {
  const bruto = armazenamento.getItem(CHAVE);
  if (!bruto) return null;
  try {
    const dados = JSON.parse(bruto);
    if (!dados || dados.formato !== 1 || !Array.isArray(dados.produtos)) return null;
    return dados;
  } catch {
    return null;
  }
}

export function salvar(armazenamento, dados) {
  armazenamento.setItem(CHAVE, JSON.stringify(dados));
}

export function garantirBanco(armazenamento) {
  const existente = carregar(armazenamento);
  if (existente) return existente;
  const novo = criarBanco();
  salvar(armazenamento, novo);
  return novo;
}

export function buscarProdutos(produtos, texto) {
  const t = (texto || "").trim().toLowerCase();
  if (!t) return produtos;
  return produtos.filter(
    (p) => p.nome.toLowerCase().includes(t) || p.codigo.includes(t) || p.categoria.toLowerCase().includes(t),
  );
}

export function estoqueBaixo(produtos) {
  return produtos.filter((p) => p.estoque <= p.minimo);
}

export function autenticar(usuarios, usuario, pin) {
  const achado = usuarios.find((u) => u.usuario === (usuario || "").trim().toLowerCase());
  if (!achado || achado.pin !== String(pin || "").trim()) return null;
  return achado;
}

export function vendasDoDia(vendas, dataISO) {
  return vendas.filter((v) => v.data === dataISO);
}

export function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}
