const bcrypt = require('bcryptjs');
const hash = '$2b$10$oYPhMLTxs1QGvL5Uig.EHeWf8WGG7mhWgaPYfSJprLDh9LG/aNIwy';
const password = 'admin123';

bcrypt.compare(password, hash).then(res => {
    console.log('Password match:', res);
});
