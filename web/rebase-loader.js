module.exports = function rebase(source) {
  const base = this.getOptions().base;
  return source.replace(/url\((["']?)\/(?!\/)/g, (m, q) => `url(${q}${base}`);
};
