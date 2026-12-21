const path = require('path');
const HtmlPlugin = require('html-webpack-plugin');
const CssPlugin = require('mini-css-extract-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const CssMinimizer = require('css-minimizer-webpack-plugin');
const webpack = require('webpack');

module.exports = (env, argv) => {
  const prod = argv.mode === 'production';
  const base = (process.env.BASE || '/').replace(/\/?$/, '/');
  const readOnly = process.env.STATIC === '1';
  return {
    context: path.resolve(__dirname, 'web'),
    entry: './src/index.js',
    output: {
      path: path.resolve(__dirname, 'web/dist'),
      filename: prod ? 'assets/[name].[contenthash:8].js' : 'assets/[name].js',
      publicPath: base,
      clean: true
    },
    devtool: prod ? false : 'source-map',
    module: { rules: [{ test: /\.css$/, use: [CssPlugin.loader, { loader: 'css-loader', options: { url: { filter: (u) => !u.startsWith('/') } } }, { loader: path.resolve(__dirname, 'web/rebase-loader.js'), options: { base } }] }] },
    plugins: [
      new webpack.DefinePlugin({ __BASE__: JSON.stringify(base), __STATIC__: JSON.stringify(readOnly) }),
      new HtmlPlugin({ template: './src/index.html', templateParameters: { base } }),
      new CssPlugin({ filename: prod ? 'assets/[name].[contenthash:8].css' : 'assets/[name].css' }),
      new CopyPlugin({ patterns: [{ from: 'public', to: '.' }] })
    ],
    optimization: { minimizer: ['...', new CssMinimizer()] }
  };
};
