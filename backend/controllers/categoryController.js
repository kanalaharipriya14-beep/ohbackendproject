const Category = require('../models/Category');
const Opportunity = require('../models/Opportunity');
const ApiError = require('../utils/ApiError');
const { getCategoryCountsMap } = require('../services/opportunityService');

/**
 * GET /api/categories
 * Public list of categories with real published opportunity counts from MongoDB.
 */
const getCategories = async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
    const filter = includeInactive ? {} : { isActive: true };

    const [categories, countsMap] = await Promise.all([
      Category.find(filter).sort({ createdAt: 1, name: 1 }),
      getCategoryCountsMap(),
    ]);

    const enrichedCategories = categories.map((categoryDoc) => ({
      ...categoryDoc.toJSON(),
      opportunityCount: countsMap[String(categoryDoc._id)] || 0,
    }));

    return res.status(200).json({
      success: true,
      message: 'Categories retrieved successfully.',
      data: { categories: enrichedCategories },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/categories (Admin only)
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, color, isActive = true } = req.body;

    // Prevent duplicate category names (case-insensitive check)
    const existingCategory = await Category.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
    if (existingCategory) {
      return next(new ApiError(409, 'A category with this name already exists.'));
    }

    const newCategory = await Category.create({
      name: name.trim(),
      description: description.trim(),
      icon: icon || 'Briefcase',
      color: color || '#635BFF',
      isActive: Boolean(isActive),
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: { category: newCategory },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/categories/:id (Admin only)
 */
const updateCategory = async (req, res, next) => {
  try {
    const categoryDoc = await Category.findById(req.params.id);
    if (!categoryDoc) {
      return next(new ApiError(404, 'Category not found.'));
    }

    const { name, description, icon, color, isActive } = req.body;

    if (name !== undefined && name.trim().toLowerCase() !== categoryDoc.name.toLowerCase()) {
      const duplicateCategory = await Category.findOne({
        name: new RegExp(`^${name.trim()}$`, 'i'),
        _id: { $ne: categoryDoc._id },
      });
      if (duplicateCategory) {
        return next(new ApiError(409, 'Another category with this name already exists.'));
      }
      categoryDoc.name = name.trim();
    }

    if (description !== undefined) categoryDoc.description = description.trim();
    if (icon !== undefined) categoryDoc.icon = icon.trim();
    if (color !== undefined) categoryDoc.color = color.trim();
    if (isActive !== undefined) categoryDoc.isActive = Boolean(isActive);

    const updatedCategory = await categoryDoc.save();

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      data: { category: updatedCategory },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/categories/:id (Admin only)
 * Prevents deletion if any opportunity still references this category.
 */
const deleteCategory = async (req, res, next) => {
  try {
    const categoryDoc = await Category.findById(req.params.id);
    if (!categoryDoc) {
      return next(new ApiError(404, 'Category not found.'));
    }

    const linkedCount = await Opportunity.countDocuments({ category: categoryDoc._id });
    if (linkedCount > 0) {
      return next(
        new ApiError(
          409,
          `Cannot delete "${categoryDoc.name}" because ${linkedCount} opportunity(ies) belong to it. Deactivate it instead.`
        )
      );
    }

    await categoryDoc.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
