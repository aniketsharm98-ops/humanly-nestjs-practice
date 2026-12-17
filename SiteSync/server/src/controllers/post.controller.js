const asyncHandler = require('../utils/asyncHandler');
const postService = require('../services/post.service');

const listPosts = asyncHandler(async (req, res) => {
  const posts = await postService.listPosts({
    status: req.query.status,
    categorySlug: req.query.category,
    tagSlug: req.query.tag,
    search: req.query.search,
  });
  res.json({ success: true, data: posts });
});

const getPost = asyncHandler(async (req, res) => {
  const post = await postService.getPostById(Number(req.params.id));
  res.json({ success: true, data: post });
});

const createPost = asyncHandler(async (req, res) => {
  const post = await postService.createPost(req.body, req.user.id);
  res.status(201).json({ success: true, data: post });
});

const updatePost = asyncHandler(async (req, res) => {
  const post = await postService.updatePost(Number(req.params.id), req.body, req.user.id);
  res.json({ success: true, data: post });
});

const deletePost = asyncHandler(async (req, res) => {
  await postService.deletePost(Number(req.params.id), req.user.id);
  res.json({ success: true, message: 'Post deleted.' });
});

module.exports = {
  listPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
};
