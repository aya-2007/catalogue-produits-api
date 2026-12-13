// Crée une erreur portant un code HTTP, interprétée par errorHandler.
module.exports = (status, message, details) =>
  Object.assign(new Error(message), { status, details });