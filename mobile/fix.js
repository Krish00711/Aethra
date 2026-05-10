const fs = require('fs');
['app/(tabs)/profile.tsx', 'app/workout/active.tsx', 'app/workout/gym.tsx'].forEach(f => {
  let c = fs.readFileSync(f, 'utf8');
  c = c.split('#2F80ED').join("'#2F80ED'");
  // It might be doubly quoted now if it was already quoted somehow, let's fix that
  c = c.split("''#2F80ED''").join("'#2F80ED'");
  fs.writeFileSync(f, c);
});
console.log('Fixed quotes.');
