const path = require('path');
const HtmlPlugin = require('html-webpack-plugin');
const CssPlugin = require('mini-css-extract-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const CssMinimizer = require('css-minimizer-webpack-plugin');

module.exports = (env, argv) => {
  const prod = argv.mode === 'production';
  return {
    context: path.resolve(__dirname, 'web'),
    entry: './src/index.js',
    output: {
      path: path.resolve(__dirname, 'web/dist'),
      filename: prod ? 'assets/[name].[contenthash:8].js' : 'assets/[name].js',
      publicPath: '/',
      clean: true
    },
    devtool: prod ? false : 'source-map',
    module: { rules: [{ test: /\.css$/, use: [CssPlugin.loader, { loader: 'css-loader', options: { url: { filter: (u) => !u.startsWith('/') } } }] }] },
    plugins: [
      new HtmlPlugin({ template: './src/index.html' }),
      new CssPlugin({ filename: prod ? 'assets/[name].[contenthash:8].css' : 'assets/[name].css' }),
      new CopyPlugin({ patterns: [{ from: 'public', to: '.' }] })
    ],
    optimization: { minimizer: ['...', new CssMinimizer()] }
  };
};
