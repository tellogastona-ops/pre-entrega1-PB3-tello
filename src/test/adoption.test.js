import request from 'supertest';
import { expect } from 'chai';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/user.model.js';
import Pet from '../models/pet.model.js';

describe('Test funcional del router adoption.router.js', function () {
  this.timeout(20000);

  let createdAdoptionId;
  let testUserId;
  let testPetId;

  before(async () => {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/coderhouse';

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }

    if (mongoose.connection.readyState === 2) {
      await new Promise((resolve, reject) => {
        mongoose.connection.once('connected', resolve);
        mongoose.connection.once('error', reject);
      });
    }

    const user = await User.create({
      first_name: 'Test',
      last_name: 'Adopter',
      email: `test.adopter.${Date.now()}@mail.com`,
      password: 'hashedpassword123',
    });
    testUserId = user._id.toString();

    const pet = await Pet.create({
      name: 'FirulaisTest',
      specie: 'perro',
      birthDate: '2023-01-01',
    });
    testPetId = pet._id.toString();
  });

  after(async () => {
    if (createdAdoptionId) {
      await request(app).delete(`/api/adoptions/${createdAdoptionId}`);
    }
    if (testUserId) {
      await User.findByIdAndDelete(testUserId);
    }
    if (testPetId) {
      await Pet.findByIdAndDelete(testPetId);
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  it('Debe retornar todas las adopciones mediante GET /api/adoptions', async () => {
    const { status, body } = await request(app).get('/api/adoptions');
    expect(status).to.equal(200);
    expect(body).to.be.an('object');
    expect(body.payload).to.be.an('array');
  });

  it('Debe crear una adopción válida mediante POST /api/adoptions/:uid/:pid', async () => {
    const { status, body } = await request(app).post(`/api/adoptions/${testUserId}/${testPetId}`);
    expect(status).to.be.oneOf([200, 201]);
    expect(body).to.be.an('object');
    expect(body.payload).to.be.an('object');
    expect(body.payload).to.have.property('_id');
    createdAdoptionId = body.payload._id;
  });

  it('Debe retornar una adopción por ID mediante GET /api/adoptions/:aid', async () => {
    expect(createdAdoptionId).to.exist;
    const { status, body } = await request(app).get(`/api/adoptions/${createdAdoptionId}`);
    expect(status).to.equal(200);
    expect(body).to.be.an('object');
    expect(body.payload._id).to.equal(createdAdoptionId);
  });

  it('Debe fallar al intentar crear una adopción con IDs inválidos o inexistentes', async () => {
    const { status } = await request(app).post('/api/adoptions/uid_falso/pid_falso');
    expect(status).to.be.oneOf([400, 404, 500]);
  });

  it('Debe fallar al consultar una adopción con ID inexistente', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const { status } = await request(app).get(`/api/adoptions/${fakeId}`);
    expect(status).to.be.oneOf([404, 500]);
  });

  it('Debe fallar al eliminar una adopción con ID inexistente o inválido', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const resNotFound = await request(app).delete(`/api/adoptions/${fakeId}`);
    expect(resNotFound.status).to.be.oneOf([404, 500]);

    const resInvalid = await request(app).delete('/api/adoptions/id_invalido');
    expect(resInvalid.status).to.be.oneOf([400, 404, 500]);
  });

  it('Debe eliminar una adopción existente mediante DELETE /api/adoptions/:aid', async () => {
    expect(createdAdoptionId).to.exist;
    const { status, body } = await request(app).delete(`/api/adoptions/${createdAdoptionId}`);
    expect(status).to.equal(200);
    expect(body).to.be.an('object');
    expect(body.status).to.equal('success');
    createdAdoptionId = null;
  });
});