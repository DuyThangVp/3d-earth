const path = require('path')
// Import HTML plugin
const HTMLWebpackPlugin = require('html-webpack-plugin')
// Copy entire directory
const CopyWebpackPlugin = require('copy-webpack-plugin')
// Import clean plugin
const { CleanWebpackPlugin } = require('clean-webpack-plugin')

const ESLintPlugin = require('eslint-webpack-plugin')

// All configuration information in webpack should be written in module.exports
module.exports = {
  devServer: {
    port: '8088'
  },
  // Specify entry file
  entry: './src/ts/index.ts',
  // Specify output directory
  output: {
    // Specify output directory
    path: path.resolve(__dirname, 'dist'),
    // Output filename
    filename: 'bundle.js',
    libraryTarget: 'umd',
    // Tell webpack not to use arrow functions
    // By default, the output is an immediately executed arrow function, which cannot be executed in IE 11!
    // With the following configuration, the outermost layer is no longer an arrow function when webpack bundles
    // Webpack new version no longer wants to be compatible with IE! 233
    environment: {
      arrowFunction: false,
    },
  },
  // Specify modules to use when webpack bundles
  module: {
    // Specify rules to load
    rules: [
      {
        // test specifies files where the rule applies
        test: /\.ts$/,
        // Loader to use
        // Webpack loads "from back to front"!
        use: [
          // Configure babel
          {
            // Specify loader
            loader: 'babel-loader',
            // Set babel
            options: {
              // Set predefined environment
              presets: [
                [
                  // Specify environment plugin
                  '@babel/preset-env',
                  // Configuration information
                  {
                    // Target browsers to be compatible with
                    targets: {
                      chrome: '58',
                      ie: '11',
                    },
                    // Specify corejs version
                    // Version in package.json is 3.8.1
                    corejs: '3',
                    // How to use corejs, "usage" means load on demand
                    useBuiltIns: 'usage',
                  },
                ],
              ],
            },
          },
          'ts-loader',
        ],
        // Files to exclude
        exclude: /node-modules/,
      },
      {
        test: /\.(css|scss|sass)$/i,
        use: ['style-loader', 'css-loader'],
      },
      // Shaders
      {
        test: /\.(glsl|vs|fs)$/,
        loader: 'ts-shader-loader',
      },
    ],
  },

  // Configure Webpack plugins
  plugins: [
    // new CleanWebpackPlugin(),
    new HTMLWebpackPlugin({
      template: './src/index.html',
    }),
    // Copy entire directory
    new CopyWebpackPlugin({
      patterns: [{ from: path.resolve(__dirname, './static') }],
    }),

    new ESLintPlugin({
      context: './src', // Check directory
      extensions: ['js', 'jsx', 'ts', 'tsx'], // File extensions
    }),
  ],
  // Used to set module resolution
  resolve: {
    extensions: ['.tsx', '.ts', '.js'],
  },
  // Will warn you if bundle is too large
  performance: {
    hints: false,
  },
}
