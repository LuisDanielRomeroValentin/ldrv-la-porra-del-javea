import fs from 'node:fs';
import path from 'node:path';

/**
 * Almacén JSON local, sin dependencias nativas.
 * Suficiente para una porra de aficionados y cómodo para la demo.
 */
export class Store {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
    this.data = null;
  }

  /** Carga la base de datos o la crea con los datos de ejemplo. */
  init(createSeed) {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });

    if (fs.existsSync(this.filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.matches)) {
          parsed.predictions ??= [];
          parsed.sessions ??= {};
          this.data = parsed;
          return this.data;
        }
        throw new Error('Estructura inesperada');
      } catch (error) {
        const backup = `${this.filePath}.corrupto-${Date.now()}.json`;
        try {
          fs.renameSync(this.filePath, backup);
          console.warn(`[store] Base de datos ilegible; se guardó una copia en ${backup}`);
        } catch {
          console.warn(`[store] Base de datos ilegible (${error.message}); se regenera.`);
        }
      }
    }

    this.data = createSeed();
    this.save();
    return this.data;
  }

  save() {
    if (!this.data) return;
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    try {
      fs.renameSync(tmp, this.filePath);
    } catch {
      fs.copyFileSync(tmp, this.filePath);
      fs.unlinkSync(tmp);
    }
  }

  replace(data) {
    this.data = data;
    this.save();
  }
}
