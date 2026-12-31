const noteRepository = require('../repositories/noteRepository');

const notFound = (res) => res.status(404).json({ message: 'Catatan tidak ditemukan' });
const pick = ({ date, title, content }) => ({ date, title: title?.trim() || null, content });

exports.list = async (req, res) => {
  const notes = await noteRepository.findAll(req.user.id);
  res.json(notes);
};

exports.create = async (req, res) => {
  const note = await noteRepository.create(req.user.id, pick(req.body));
  res.status(201).json(note);
};

exports.update = async (req, res) => {
  const note = await noteRepository.update(req.user.id, req.params.id, pick(req.body));
  if (!note) return notFound(res);
  return res.json(note);
};

exports.remove = async (req, res) => {
  const deleted = await noteRepository.remove(req.user.id, req.params.id);
  return deleted ? res.status(204).end() : notFound(res);
};
