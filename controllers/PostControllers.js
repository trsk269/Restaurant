const Post = require("../models/postModel");
const User = require("../models/userModel");
const path = require("path");
const fs = require("fs");
const { v4: uuid } = require("uuid");
const HttpError = require("../models/errorModel");
const { error } = require("console");

// ==================================== CREATE A POST ===========================
//POST : api/posts
//protected
const createPost = async (req, res, next) => {
  try {
    let { title, category, description, thumbnail } = req.body;
    if (!title || !category || !description || !thumbnail) {
      return next(
        new HttpError("Fill in all fields and choose thumbnail", 422),
      );
    }

    const newPost = await Post.create({
      title,
      category,
      description,
      thumbnail,
      creator: req.user.id,
    });
    if (!newPost) {
      return next(new HttpError("Post couldn't be created", 422));
    }

    // Find user and increment post count by 1
    const currentUser = await User.findById(req.user.id);
    if (currentUser) {
      const userPostCount = currentUser.posts + 1;
      await User.findByIdAndUpdate(req.user.id, { posts: userPostCount });
    }

    res.status(200).json(newPost);
  } catch (err) {
    return next(new HttpError(err.message, 500));
  }
};

// ==================================== GET ALL POSTS ===========================
//get : api/posts
//protected
const getPosts = async (req, res, next) => {
  try {
    const posts = await Post.find().sort({ updatedAt: -1 });
    res.status(200).json(posts);
  } catch (error) {
    return next(new HttpError(error.message, 500));
  }
};

// ==================================== Get Single post ===========================
//get : api/posts/:id
//unprotected
const getPost = async (req, res, next) => {
  try {
    const postId = req.params.id;
    const post = await Post.findById(postId);
    if (!post) {
      return next(new HttpError("Post not found", 404));
    }
    res.status(200).json(post);
  } catch (error) {
    return next(new HttpError(error.message, 500));
  }
};

// ==================================== Get posts by category ===========================
//POST : api/posts/categories/:category
//unprotected
const getCatPosts = async (req, res, next) => {
  try {
    const { category } = req.params;
    const catPosts = await Post.find({ category }).sort({ createdAt: -1 });
    res.status(200).json(catPosts);
  } catch (error) {
    return next(new HttpError(error.message, 500));
  }
};

// ==================================== Get User/Author by POST ===========================
//POST : api/posts/users/:id
//protected
const getUserPosts = async (req, res, next) => {
  try {
    const { id } = req.params;
    const posts = await Post.find({ creator: id }).sort({ createdAt: -1 });
    res.status(200).json(posts);
  } catch (error) {
    return next(new HttpError(error.message, 500));
  }
};

// ==================================== Edit post ===========================
//PATCH : api/posts/:id
//protected
const editPost = async (req, res, next) => {
  try {
    let updatedPost;
    const postId = req.params.id;
    let { title, category, description, thumbnail } = req.body;

    // ReactQuill has a paragraph opening and closing tag with a break tag in between so there 11 characters in there already
    if (!title || !category || description.length < 12) {
      return next(new HttpError("Fill in all the fields", 422));
    }

    // get old post from database
    const oldPost = await Post.findById(postId);
    if (!oldPost) {
      return next(new HttpError("Post not found", 404));
    }

    if (req.user.id == oldPost.creator) {
      if (!thumbnail) {
        updatedPost = await Post.findByIdAndUpdate(
          postId,
          { title, category, description },
          { new: true },
        );
      } else {
        updatedPost = await Post.findByIdAndUpdate(
          postId,
          { title, category, description, thumbnail },
          { new: true },
        );
      }
    } else {
      return next(
        new HttpError("You are not authorized to edit this post", 403),
      );
    }

    if (!updatedPost) {
      return next(new HttpError("Could not update the post", 400));
    }

    res.status(200).json(updatedPost);
  } catch (error) {
    return next(new HttpError(error.message, 500));
  }
};

// ==================================== Delete post ===========================
//delete: api/posts/:id
//protected
const deletePost = async (req, res, next) => {
  try {
    const postId = req.params.id;
    if (!postId) {
      return next(new HttpError("post unavailable", 400));
    }
    const post = await Post.findById(postId);
    if (!post) {
      return next(new HttpError("Post not found", 404));
    }

    if (req.user.id == post.creator) {
      await Post.findByIdAndDelete(postId);
      // find the user and reduce the post count
      const currentUser = await User.findById(req.user.id);
      if (currentUser) {
        const userPostCount = Math.max(0, currentUser.posts - 1);
        await User.findByIdAndUpdate(req.user.id, { posts: userPostCount });
      }
      res.json(`Post ${postId} deleted successfuly.`);
    } else {
      return next(new HttpError("Post could'nt deleted", 403));
    }
  } catch (error) {
    return next(new HttpError(error.message, 500));
  }
};

module.exports = {
  createPost,
  getPosts,
  getPost,
  getCatPosts,
  getUserPosts,
  editPost,
  deletePost,
};
