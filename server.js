const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const cors = require('cors');

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cors());

// "Banco de dados" fictício
let users = [
  { id: 1, email: 'teste@apto.com', password: '$2a$10$...', resetToken: null, resetTokenExp: null }
];

// Configuração do Nodemailer (exemplo com Gmail)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'SEU_EMAIL@gmail.com',
    pass: 'SUA_SENHA_APP' // use senha de app, não a normal
  }
});

// ========================
// Recuperar senha
// ========================
app.post('/recuperar-senha', (req, res) => {
  const { email } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).send('E-mail não cadastrado');

  // Gerar token seguro
  const token = crypto.randomBytes(32).toString('hex');
  const expiration = Date.now() + 3600000; // 1 hora

  user.resetToken = token;
  user.resetTokenExp = expiration;

  // Link de redefinição
  const resetLink = `http://localhost:3000/reset-senha.html?token=${token}&email=${encodeURIComponent(email)}`;

  // Enviar e-mail
  transporter.sendMail({
    from: '"Apto" <SEU_EMAIL@gmail.com>',
    to: user.email,
    subject: 'Redefinir senha',
    html: `<p>Clique no link para redefinir sua senha:</p><a href="${resetLink}">${resetLink}</a>`
  }, (err, info) => {
    if (err) return res.status(500).send('Erro ao enviar e-mail');
    res.send('Instruções enviadas para seu e-mail');
  });
});

// ========================
// Resetar senha
// ========================
app.post('/reset-senha', async (req, res) => {
  const { email, token, password } = req.body;
  const user = users.find(u => u.email === email);

  if (!user) return res.status(404).send('Usuário não encontrado');
  if (user.resetToken !== token) return res.status(400).send('Token inválido');
  if (Date.now() > user.resetTokenExp) return res.status(400).send('Token expirado');

  // Atualizar senha
  const hashed = await bcrypt.hash(password, 10);
  user.password = hashed;

  // Limpar token
  user.resetToken = null;
  user.resetTokenExp = null;

  res.send('Senha redefinida com sucesso!');
});

app.listen(3000, () => console.log('Servidor rodando em http://localhost:3000'));



// ========================
// Cadastro
// ========================
app.post('/cadastro', async (req, res) => {
  const { email, password } = req.body;
  
  const existing = users.find(u => u.email === email);
  if(existing) return res.status(400).send('E-mail já cadastrado');

  const hashed = await bcrypt.hash(password, 10);
  const newUser = {
    id: users.length + 1,
    email,
    password: hashed,
    resetToken: null,
    resetTokenExp: null
  };

  users.push(newUser);
  res.send('Cadastro realizado com sucesso!');
});


// ========================
// Login
// ========================
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email);

  if(!user) return res.status(404).send('Usuário não encontrado');

  const match = await bcrypt.compare(password, user.password);
  if(!match) return res.status(400).send('Senha incorreta');

  res.send('Login realizado com sucesso!');
});
